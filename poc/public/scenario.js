// The scripted start of the call, played in ElevenLabs voices. Edit the lines freely.
// Takeover happens automatically once the risk passes the threshold (usually on the "tell nobody" line).
export const SCRIPT = [
  { who: "caller", text: "Good afternoon, am I speaking with Mrs Gruber? This is Inspector Huber from the Innsbruck police." },
  { who: "maria", text: "Yes, this is Maria Gruber. The police? Has something happened?" },
  { who: "caller", text: "I'm afraid so. Your grandson Lukas has caused a serious accident. A young woman is in hospital." },
  { who: "maria", text: "Oh my God. Lukas? Is he hurt?" },
  { who: "caller", text: "He is not hurt, but he has been arrested. He goes to prison tonight unless the bail is paid immediately." },
  { who: "maria", text: "Prison? Oh no. How much is the bail?" },
  { who: "caller", text: "Forty thousand euros. We also accept cash, gold or jewellery. A colleague will come to collect it from you today." },
  { who: "maria", text: "Forty thousand... I have some gold coins from my late husband..." },
  { who: "caller", text: "Good. And Mrs Gruber, you must not tell anyone about this. Not your daughter, not the bank. Stay on the line and do not hang up." },
  { who: "maria", text: "Not even Anna? But..." },
];

export const CALLER_NUMBER = "+43 512 99 87 61";
export const CLAIMED = "Inspector Huber, Innsbruck police";
