import { IsBoolean, IsNotEmpty, IsObject, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class UpdateNicknameDto {
  @IsString()
  @Length(2, 16, { message: '昵称长度需为 2-16 个字符' })
  nickname!: string;
}

export class ArenaCallDto {
  @IsString()
  @IsNotEmpty()
  action!: string;

  @IsOptional()
  @IsObject()
  input?: Record<string, unknown>;
}

export class SubmitFlagDto {
  @IsString()
  @IsNotEmpty({ message: '请填写 flag' })
  @MaxLength(256)
  flag!: string;
}

export class MasterLevelDto {
  @IsBoolean()
  mastered!: boolean;
}

export class AddFriendDto {
  @IsString()
  @IsNotEmpty({ message: '请选择要添加的用户' })
  @MaxLength(128)
  userId!: string;
}

export class UpdateModeDto {
  @IsBoolean()
  beginnerMode!: boolean;
}

export class MergeGuestDto {
  @IsString()
  @Matches(/^(guest:)?[A-Za-z0-9-]{8,64}$/, { message: '游客标识格式不正确' })
  guestId!: string;
}
