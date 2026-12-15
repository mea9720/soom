import { IsString, IsNumber, IsOptional, Min, MinLength } from 'class-validator';

export class CreateCarDto {
  @IsString()
  @MinLength(1)
  make: string;

  @IsString()
  @MinLength(1)
  model: string;

  @IsNumber()
  @Min(1900)
  year: number;

  @IsNumber()
  @Min(0)
  mileage: number;

  @IsOptional()
  @IsString()
  vin?: string;

  @IsString()
  transmission: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsNumber()
  @Min(0)
  startingPrice: number;

  @IsOptional()
  @IsString({ each: true })
  images?: string[];

  @IsOptional()
  isAuction?: any;

  @IsOptional()
  @IsString()
  seatsType?: string;

  @IsOptional()
  @IsString()
  sunroof?: string;

  @IsOptional()
  @IsString()
  tiresCondition?: string;

  @IsOptional()
  @IsString()
  mirrors?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsString()
  trunkType?: string;

  @IsOptional()
  @IsString()
  engineSize?: string;

  @IsOptional()
  @IsString()
  driveModes?: string;

  @IsOptional()
  @IsString()
  usageType?: string;

  @IsOptional()
  @IsString()
  location?: string;
}
