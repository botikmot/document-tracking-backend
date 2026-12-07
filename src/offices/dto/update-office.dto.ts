import { OfficeCategory } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class UpdateOfficeDto {
  @IsOptional()
  @IsString()
  officeCode?: string;

  @IsOptional()
  @IsString()
  officeName?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  parentOfficeId?: string;

  @IsOptional()
  @IsString()
  organizationUnitId!: string;

  @IsEnum(OfficeCategory)
  category!: OfficeCategory;

  @IsOptional()
  @IsUUID()
  officeHeadUserId?: string | null;

  @IsOptional()
  @IsBoolean()
  isAllowedTransactionsPage?: boolean;
}
