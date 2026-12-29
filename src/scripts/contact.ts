// /contatti/ (spec docs/spec/CON-contatti.md). The form uses method="dialog": with no <dialog> ancestor the browser
// does nothing on submit, so no request is made with or without this script (CON-2). With JS, a valid submit goes to
// the one sender of src/lib/contact/send.ts and the result is said in the live region; nothing is stored.
import { normalize, sender } from '../lib/contact/send';

const form = document.querySelector<HTMLFormElement>('form[data-contact]');
const status = document.querySelector<HTMLElement>('[data-contact-status]');

if (form && status) {
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const data = new FormData(form);
    const message = normalize({ nome: data.get('nome'), cognome: data.get('cognome'), email: data.get('email'), note: data.get('note') });
    if (!message) { form.reportValidity(); return; } // CON-4: e.g. fields of spaces only; the sender is not called
    const result = await sender.send(message);
    // Only a sender that really delivered may say so; today the sender is notConnected (CON-3).
    status.textContent = result.ok ? '' : (status.dataset.notActive ?? '');
  });
}
