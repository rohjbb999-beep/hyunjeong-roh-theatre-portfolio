const contactEndpoint =
  import.meta.env.VITE_CONTACT_FORM_URL ||
  'https://script.google.com/macros/s/AKfycby_P3KLCX34ZiNHEsSCQp_GcsJQowZ__ETY8qtrJ5Nw374bm7st962b6XEq_tHutohn/exec';

interface ContactFields {
  senderName: string;
  senderEmail: string;
  message: string;
  website: string;
}

export function sendPortfolioMessage(fields: ContactFields, requestId: string, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    // A form target lets Apps Script return a browser acknowledgement without a CORS preflight.
    const frame = document.createElement('iframe');
    frame.name = `contact-${requestId}`;
    frame.hidden = true;
    frame.title = 'Contact form response';

    const form = document.createElement('form');
    form.hidden = true;
    form.method = 'POST';
    form.action = contactEndpoint;
    form.target = frame.name;

    for (const [name, value] of Object.entries({ ...fields, requestId, siteOrigin: window.location.origin })) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.append(input);
    }

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('Delivery could not be confirmed. Try again or use Email directly.'));
    }, 25000);

    function cleanup() {
      window.clearTimeout(timeout);
      window.removeEventListener('message', receiveStatus);
      signal.removeEventListener('abort', abort);
      form.remove();
      frame.remove();
    }

    function abort() {
      cleanup();
      reject(new DOMException('Submission cancelled', 'AbortError'));
    }

    function receiveStatus(event: MessageEvent) {
      const origin = new URL(event.origin === 'null' ? 'about:blank' : event.origin);
      if (origin.protocol !== 'https:' || (origin.hostname !== 'script.google.com' &&
          !origin.hostname.endsWith('-script.googleusercontent.com') &&
          origin.hostname !== 'script.googleusercontent.com')) return;
      if (event.data?.type !== 'portfolio-contact' || event.data.requestId !== requestId) return;
      cleanup();
      if (event.data.status === 'sent') {
        resolve();
      } else {
        reject(new Error(event.data.status === 'invalid'
          ? 'Please check the contact details and try again.'
          : 'Your message could not be sent right now. Try again or use Email directly.'));
      }
    }

    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, { once: true });
    window.addEventListener('message', receiveStatus);
    document.body.append(frame, form);
    form.submit();
  });
}
