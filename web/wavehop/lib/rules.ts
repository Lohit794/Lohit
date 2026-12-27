export const reasons = ["Sexual content", "Possible minor", "Harassment or hate", "Spam or scam", "Other unsafe behavior"];
export const lanes = ["Worldwide", "English", "हिन्दी", "తెలుగు", "Español", "Français", "Português", "العربية", "বাংলা", "தமிழ்", "Deutsch", "日本語", "한국어"];
export const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
export type Mode = 'random' | 'host' | 'guest';
export type EventPacket = {description?: RTCSessionDescriptionInit; candidates?: RTCIceCandidateInit[]};
export type Reply = {
  state: 'waiting' | 'matched' | 'ended' | 'ok' | 'expired' | 'limit' | 'busy' | 'invalid' | 'paused';
  initiator?: boolean;
  inbox?: {seq:number; data:EventPacket}[];
};
