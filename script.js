// Contact form: posts to the backend API and shows the result.
const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');

// Highlight the nav link for the section currently in view
const navLinks = document.querySelectorAll('.nav-links a');
const sections = document.querySelectorAll('main section[id]');
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
      });
    });
  },
  { rootMargin: '-40% 0px -55% 0px' }
);
sections.forEach((section) => observer.observe(section));

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(form).entries());
  const submitBtn = form.querySelector('button[type="submit"]');

  if (!data.name?.trim() || !data.email?.trim() || !data.message?.trim()) {
    showStatus('Please fill in your name, email and message.', 'err');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';
  showStatus('', '');

  try {
    // Relative URL works when the frontend is served by the backend.
    // If you host the frontend elsewhere, set the full backend URL here.
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();

    if (!response.ok) throw new Error(result.error || 'Something went wrong.');

    form.reset();
    showStatus('Thanks! Your message has been sent.', 'ok');
  } catch (err) {
    showStatus(err.message || 'Could not send your message. Please try again.', 'err');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Message';
  }
});

function showStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}
