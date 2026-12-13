const copy = {
  hu: ['Vissza a Connectbe', 'A Connect ellenőrzi a fizetés állapotát.'],
  en: ['Return to Connect', 'Connect checks the status of your payment.'],
  de: ['Zurück zu Connect', 'Connect prüft den Status deiner Zahlung.'],
  fr: ['Retour à Connect', 'Connect vérifie l’état de votre paiement.'],
  es: ['Volver a Connect', 'Connect comprueba el estado del pago.'],
  it: ['Torna a Connect', 'Connect verifica lo stato del pagamento.'],
  pt: ['Voltar ao Connect', 'O Connect verifica o estado do pagamento.'],
  ro: ['Înapoi la Connect', 'Connect verifică starea plății.'],
  sk: ['Späť do Connectu', 'Connect overí stav platby.'],
  cs: ['Zpět do Connectu', 'Connect ověří stav platby.'],
  pl: ['Wróć do Connect', 'Connect sprawdzi status płatności.'],
  uk: ['Повернутися до Connect', 'Connect перевірить стан оплати.'],
  ru: ['Вернуться в Connect', 'Connect проверит статус оплаты.'],
};
const language = navigator.language.toLowerCase().split('-')[0];
const [button, message] = copy[language] ?? copy.en;
document.documentElement.lang = copy[language] ? language : 'en';
const open = document.querySelector('#open');
open.textContent = button;
document.querySelector('#status').textContent = message;
const id = new URLSearchParams(location.hash.slice(1)).get('order');
if (id && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) {
  open.href += '?order=' + encodeURIComponent(id);
}
