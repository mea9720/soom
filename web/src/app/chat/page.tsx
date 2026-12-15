"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { Search, Send, Image, User, CheckCheck, Loader2, Sparkles, MessageSquare } from "lucide-react";

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  imageUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

interface Conversation {
  id: string;
  otherUser: {
    id: string;
    name: string;
    isShowroom?: boolean;
  };
  lastMessageContent: string | null;
  lastMessageSenderId: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
}

const API_URL = "http://localhost:3000";

// Helper: يضمن أن رابط الصورة مطلق دائماً
const resolveImageUrl = (url: string | null): string | null => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  // مسار نسبي → نضيف عنوان الـ API
  return `${API_URL}${url.startsWith("/") ? url : "/" + url}`;
};

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token, loading: authLoading } = useAuth();
  const { socket, isConnected, sendMessage, markRead } = useSocket();

  // Selected conversation ID from query param
  const queryConvId = searchParams.get("convId");
  const queryRecipientId = searchParams.get("recipientId");
  const [startingConv, setStartingConv] = useState<boolean>(false);

  // State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [convLoading, setConvLoading] = useState<boolean>(true);
  const [msgLoading, setMsgLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  // Ref flag to prevent recipientId effect from firing more than once
  const recipientHandledRef = useRef<boolean>(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  // 1. Fetch all conversations on mount
  const fetchConversations = useCallback(async () => {
    if (!token) return;
    setConvLoading(true);
    try {
      const res = await axios.get(`${API_URL}/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConversations(res.data);

      // If convId is in search query, auto select it
      if (queryConvId) {
        const found = res.data.find((c: Conversation) => c.id === queryConvId);
        if (found) setSelectedConv(found);
      }
    } catch (err) {
      console.error("Failed to load conversations", err);
    } finally {
      setConvLoading(false);
    }
  }, [token, queryConvId]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // 1b. If recipientId param is provided, open/create a conversation with that user
  // Uses a ref flag so it only fires ONCE even when dependencies change
  useEffect(() => {
    if (!queryRecipientId || !token || !user || authLoading || convLoading) return;
    if (queryRecipientId === user.id) return; // can't chat with self
    if (recipientHandledRef.current) return; // already handled — prevent infinite loop
    recipientHandledRef.current = true;

    const openOrCreateConv = async () => {
      setStartingConv(true);
      try {
        const res = await axios.post(
          `${API_URL}/chat/conversations/start/${queryRecipientId}`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const conv = res.data;
        // Build conversation object compatible with our state
        const isParticipant1 = conv.participant1Id === user.id;
        const otherUser = isParticipant1 ? conv.participant2 : conv.participant1;
        const convObj: Conversation = {
          id: conv.id,
          otherUser: otherUser || conv.otherUser,
          lastMessageContent: conv.lastMessageContent,
          lastMessageSenderId: conv.lastMessageSenderId,
          lastMessageAt: conv.lastMessageAt,
          unreadCount: isParticipant1 ? (conv.unreadCount1 ?? 0) : (conv.unreadCount2 ?? 0),
          createdAt: conv.createdAt,
        };
        setSelectedConv(convObj);
        // Add to conversations list without re-triggering fetchConversations
        setConversations((prev) => {
          const exists = prev.find((c) => c.id === convObj.id);
          if (exists) return prev;
          return [convObj, ...prev];
        });
      } catch (err) {
        console.error("Failed to start conversation with recipient", err);
        // Reset flag so user can retry manually
        recipientHandledRef.current = false;
      } finally {
        setStartingConv(false);
      }
    };

    openOrCreateConv();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryRecipientId, token, user, authLoading, convLoading]);

  // 2. Fetch messages when conversation selection changes
  useEffect(() => {
    if (!selectedConv || !token) return;

    const fetchMessages = async () => {
      setMsgLoading(true);
      try {
        const authHeader = { Authorization: `Bearer ${token}` };
        const res = await axios.get(`${API_URL}/chat/conversations/${selectedConv.id}/messages`, {
          headers: authHeader,
        });
        setMessages(res.data.messages || []);

        // Mark read in DB
        await axios.patch(`${API_URL}/chat/conversations/${selectedConv.id}/read`, {}, {
          headers: authHeader,
        });
        // Mark read in Socket
        markRead(selectedConv.id, selectedConv.otherUser.id);

        // Update local unread counter in state
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedConv.id ? { ...c, unreadCount: 0 } : c))
        );
      } catch (err) {
        console.error("Failed to load messages", err);
      } finally {
        setMsgLoading(false);
      }
    };

    fetchMessages();
  }, [selectedConv, token]);

  // 3. Listen to real-time events via global Socket instance
  useEffect(() => {
    if (!socket || !user) return;

    const handleNewMessage = ({ message, conversation }: { message: Message; conversation: Conversation }) => {
      // A. If the message belongs to the currently active conversation
      if (selectedConv && message.conversationId === selectedConv.id) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.find((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        // Mark read immediately since chat is open
        axios.patch(
          `${API_URL}/chat/conversations/${selectedConv.id}/read`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        ).catch(() => {});
        markRead(selectedConv.id, selectedConv.otherUser.id);
      }

      // B. Refresh conversation listings to update last messages and unread counts
      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === message.conversationId);
        if (idx !== -1) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            lastMessageContent: message.content,
            lastMessageSenderId: message.senderId,
            lastMessageAt: message.createdAt,
            unreadCount:
              selectedConv && selectedConv.id === message.conversationId
                ? 0
                : message.senderId !== user.id
                ? updated[idx].unreadCount + 1
                : 0,
          };
          // Sort conversations by active message dates
          return updated.sort(
            (a, b) => new Date(b.lastMessageAt || "").getTime() - new Date(a.lastMessageAt || "").getTime()
          );
        } else {
          // New conversation started
          return [conversation, ...prev];
        }
      });
    };

    const handleMessageRead = ({ conversationId }: { conversationId: string }) => {
      if (selectedConv && conversationId === selectedConv.id) {
        setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
      }
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messageRead", handleMessageRead);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messageRead", handleMessageRead);
    };
  }, [socket, selectedConv, user]);

  // 4. Scroll to bottom of chat list
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 5. Send message triggers
  const handleSend = () => {
    if (!selectedConv || !inputText.trim() || !user) return;

    sendMessage(selectedConv.id, selectedConv.otherUser.id, inputText.trim());
    setInputText("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  // 6. Handle image attachment uploads
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && selectedConv && token) {
      setUploadingImage(true);
      try {
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append("files", file);

        const res = await axios.post(`${API_URL}/uploads`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        });

        // Get uploaded image absolute URL
        const imageUrl = `${API_URL}${res.data.urls[0]}`;
        // Send image message via Socket
        sendMessage(selectedConv.id, selectedConv.otherUser.id, undefined, imageUrl);
      } catch (err) {
        console.error("Failed to upload image inside chat", err);
        alert("فشل رفع الصورة. يرجى المحاولة مرة أخرى.");
      } finally {
        setUploadingImage(false);
      }
    }
  };

  // 7. Filter active conversation list by search query
  const filteredConversations = conversations.filter((c) =>
    c.otherUser.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white justify-center items-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (startingConv) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-white justify-center items-center gap-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400 font-bold">جارٍ فتح المحادثة...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-white">
      <Navbar />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col h-[calc(100vh-180px)] max-h-[calc(100vh-180px)] min-h-[480px] overflow-hidden">
        <div className="flex-1 bg-card-bg border border-border-color rounded-3xl overflow-hidden flex flex-row h-full min-h-0">
          {/* Main Chat Panel View */}
          <section className="flex-1 flex flex-col bg-slate-950/20 min-h-0">
            {selectedConv ? (
              <>
                {/* Active Chat Header */}
                <div className="h-20 bg-background/50 border-b border-border-color px-6 flex items-center justify-between flex-row-reverse">
                  <div className="flex items-center gap-3 flex-row-reverse">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                      <User size={20} className="text-primary" />
                    </div>
                    <div className="flex flex-col text-right">
                      <span className="text-sm font-bold text-white leading-tight">
                        {selectedConv.otherUser.name}
                      </span>
                      <span className="text-[10px] text-text-gray mt-1">
                        {selectedConv.otherUser.isShowroom ? "معرض موثق 🛡️" : "عضو بائع"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isConnected && (
                      <span className="text-[10px] text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md font-bold">
                        متصل بالخادم
                      </span>
                    )}
                  </div>
                </div>

                {/* Messages Viewport */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col">
                  {msgLoading && messages.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isOwnMessage = msg.senderId === user.id;
                      return (
                        <div
                          key={msg.id}
                          className={`max-w-[70%] rounded-2xl p-4 flex flex-col text-right ${
                            isOwnMessage
                              ? "bg-primary text-background font-semibold self-start rounded-tr-none text-left"
                              : "bg-[#0F1319] text-white border border-border-color self-end rounded-tl-none"
                          }`}
                        >
                          {msg.imageUrl ? (
                            <img
                              src={resolveImageUrl(msg.imageUrl) || ""}
                              alt="صورة مرسلة"
                              className="rounded-xl max-w-xs object-cover mb-2 cursor-pointer"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                              onClick={() => window.open(resolveImageUrl(msg.imageUrl) || "", "_blank")}
                            />
                          ) : (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                          )}
                          <div
                            className={`flex items-center gap-1.5 mt-2 justify-end text-[9px] ${
                              isOwnMessage ? "text-slate-800" : "text-text-muted"
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString("ar-EG", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {isOwnMessage && (
                              <CheckCheck size={12} className={msg.isRead ? "text-slate-900" : ""} />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Text Box Bar */}
                <div className="p-4 bg-background/50 border-t border-border-color flex items-center gap-3">
                  {/* Photo Attachment Button */}
                  <div className="relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <button
                      type="button"
                      disabled={uploadingImage}
                      className="p-3 bg-slate-900 hover:bg-slate-800 border border-border-color text-text-gray hover:text-white rounded-xl transition-all cursor-pointer"
                    >
                      {uploadingImage ? (
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      ) : (
                        <Image size={20} />
                      )}
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="اكتب رسالة للدردشة الفورية..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="flex-1 bg-background border border-border-color rounded-xl py-3.5 px-4 text-sm text-white focus:outline-none focus:border-primary text-right"
                  />

                  {/* Send Button */}
                  <button
                    onClick={handleSend}
                    className="p-3.5 bg-primary hover:bg-primary-hover text-background font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
                <div className="w-16 h-16 bg-primary/10 border border-primary/20 rounded-3xl flex items-center justify-center text-primary">
                  <MessageSquare size={32} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">الرسائل والمحادثات المباشرة 💬</h3>
                  <p className="text-sm text-text-gray max-w-sm leading-relaxed">
                    اختر إحدى المحادثات النشطة مع المعارض من القائمة الجانبية لبدء التفاوض والمراسلة الحية في نفس اللحظة.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Conversations list sidebar */}
          <aside className="w-80 border-r border-border-color flex flex-col bg-background/50 h-full min-h-0">
            {/* Directs Header Search */}
            <div className="p-4 border-b border-border-color space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-1.5 flex-row-reverse text-right">
                <Sparkles size={16} className="text-primary" />
                <span>الرسائل المباشرة</span>
              </h2>
              <div className="relative">
                <input
                  type="text"
                  placeholder="ابحث عن معرض..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-border-color rounded-xl py-2 pl-4 pr-10 text-xs text-white placeholder-text-muted focus:outline-none focus:border-primary text-right"
                />
                <Search size={14} className="absolute top-3 right-3 text-text-muted" />
              </div>
            </div>

            {/* Scrollable chat row listings */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {convLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 text-primary animate-spin" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="text-center py-12 text-xs text-text-muted font-bold">
                  لا توجد محادثات نشطة
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const isSelected = selectedConv && selectedConv.id === c.id;
                  const isUnread = c.unreadCount > 0;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedConv(c)}
                      className={`w-full p-3 rounded-xl flex items-center gap-3 transition-colors text-right flex-row-reverse cursor-pointer ${
                        isSelected ? "bg-primary/10 border border-primary/20" : "hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-slate-900 border border-border-color flex items-center justify-center shrink-0">
                        <User size={18} className={isUnread ? "text-primary" : "text-text-gray"} />
                      </div>
                      <div className="flex-1 flex flex-col justify-center overflow-hidden">
                        <div className="flex justify-between items-center flex-row-reverse">
                          <span
                            className={`text-xs truncate ${
                              isUnread ? "text-white font-bold" : "text-text-gray"
                            }`}
                          >
                            {c.otherUser.name}
                          </span>
                          {c.lastMessageAt && (
                            <span className="text-[9px] text-text-muted select-none shrink-0 font-medium">
                              {new Date(c.lastMessageAt).toLocaleDateString("ar-EG", {
                                month: "numeric",
                                day: "numeric",
                              })}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[10px] truncate mt-1 ${
                            isUnread ? "text-primary font-bold" : "text-text-muted"
                          }`}
                        >
                          {c.lastMessageContent || "📷 صورة مرفقة"}
                        </p>
                      </div>
                      {isUnread && (
                        <div className="w-2.5 h-2.5 bg-primary rounded-full shrink-0 animate-pulse shadow-md" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col bg-background text-white justify-center items-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}
