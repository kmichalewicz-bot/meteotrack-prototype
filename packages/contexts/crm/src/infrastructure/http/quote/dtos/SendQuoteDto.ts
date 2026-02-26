export interface SendQuoteRequestDto {
  quoteId: string;
}

export interface SendQuoteResponseDto {
  success: boolean;
  shareToken: string;
  shareUrl: string;
}
