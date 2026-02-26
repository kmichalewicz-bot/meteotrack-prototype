export interface VoicePipelineConfig {
  port: number;
  gcpProject: string;
  deepgramApiKey: string;
  elevenLabsApiKey: string;
  anthropicApiKey: string;
  defaultVoiceId: string;
  defaultLanguage: string;
}

export function loadConfig(): VoicePipelineConfig {
  const required = (key: string): string => {
    const val = process.env[key];
    if (!val) throw new Error(`Missing required env var: ${key}`);
    return val;
  };

  return {
    port: parseInt(process.env.PORT ?? '8080', 10),
    gcpProject: process.env.GCP_PROJECT ?? 'meteotrack-master',
    deepgramApiKey: required('DEEPGRAM_API_KEY'),
    elevenLabsApiKey: required('ELEVENLABS_API_KEY'),
    anthropicApiKey: required('ANTHROPIC_API_KEY'),
    defaultVoiceId: process.env.ELEVENLABS_VOICE_ID ?? 'pNInz6obpgDQGcFmaJgB',
    defaultLanguage: process.env.DEFAULT_LANGUAGE ?? 'pl',
  };
}
