const en = {
  title: "Overwrapped", tagline: "Write a message. Wrap it far too well. Send the link.",
  message: "Your message", messageHint: "Happy Christmas! I owe you a beer.", from: "Your name", fromHint: "optional",
  layers: "How much paper?", nice: "Nice", annoying: "Annoying", cruel: "Cruel", sheets: (n) => `${n} layers`,
  wrap: "Wrap it", ready: "Wrapped! Send this link:", copy: "Copy the link", copied: "Copied!", byHand: "Press and hold the link to copy it", link: "Link to the gift", share: "Send it", again: "Wrap another one", tryIt: "Try it myself",
  promise: "No account, no tracking. The message lives in the link itself, so anyone with the link can read it.",
  gift: (from) => (from ? `A gift from ${from}` : "A gift for you"), start: "Grab the paper and pull!", left: (n) => (n === 1 ? "Last layer?" : `${n} layers to go`),
  give: "Open it without tearing", quips: ["Oh. More paper.", "Almost! (no)", "They had tape left.", "Still paper.", "It's getting smaller.", "Someone had time to spare.", "The trees say hello.", "You're doing great.", "This is the last one. Or not.", "Deep breath.", "It's in there somewhere."],
  time: (t) => `It took you ${t}.`, origin: "Written by whoever sent you this link.", skipped: "Opened without tearing. No shame.", revenge: "Take revenge: wrap one back", replay: "Again", brag: (t) => `I got through your wrapping in ${t}.`, tell: "Tell them",
  invite: "I wrapped something for you:", broken: "This gift got lost on the way. Ask for the link again.", fragile: "FRAGILE", source: "Source code",
};
const fr = {
  title: "Overwrapped", tagline: "Écris un message. Emballe-le beaucoup trop. Envoie le lien.",
  message: "Ton message", messageHint: "Joyeux Noël ! Je te dois une bière.", from: "Ton prénom", fromHint: "facultatif",
  layers: "Combien de papier ?", nice: "Gentil", annoying: "Pénible", cruel: "Cruel", sheets: (n) => `${n} couches`,
  wrap: "Emballer", ready: "C'est emballé ! Envoie ce lien :", copy: "Copier le lien", copied: "Copié !", byHand: "Appuie longuement sur le lien pour le copier", link: "Lien du cadeau", share: "Envoyer", again: "En emballer un autre", tryIt: "L'essayer moi-même",
  promise: "Pas de compte, pas de pistage. Le message est dans le lien : toute personne qui a le lien peut le lire.",
  gift: (from) => (from ? `Un cadeau de ${from}` : "Un cadeau pour toi"), start: "Attrape le papier et tire !", left: (n) => (n === 1 ? "Dernière couche ?" : `Encore ${n} couches`),
  give: "Ouvrir sans déchirer", quips: ["Oh. Encore du papier.", "Presque ! (non)", "Il restait du scotch.", "Toujours du papier.", "Ça rétrécit.", "Quelqu'un avait du temps.", "Les arbres te saluent.", "Tu te débrouilles très bien.", "C'est la dernière. Ou pas.", "Respire.", "C'est là-dedans, promis."],
  time: (t) => `Il t'a fallu ${t}.`, origin: "Écrit par la personne qui t'a envoyé ce lien.", skipped: "Ouvert sans déchirer. Aucune honte.", revenge: "Venge-toi : emballe-lui quelque chose", replay: "Recommencer", brag: (t) => `J'ai vaincu ton emballage en ${t}.`, tell: "Lui dire",
  invite: "J'ai emballé quelque chose pour toi :", broken: "Ce cadeau s'est perdu en route. Redemande le lien.", fragile: "FRAGILE", source: "Code source",
};

export const language = (navigator.languages?.[0] || navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
export const words = language === "fr" ? fr : en;

export function duration(ms) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")}`;
}
