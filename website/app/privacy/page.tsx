import type { Metadata } from 'next';
import { Page } from '@/components/frame';
export const metadata: Metadata = { title: 'Privacy', description: 'Inkulator collects nothing unless you choose to send feedback.' };
export default function Privacy() {
  return (
    <Page title="Privacy" intro="Inkulator collects nothing unless you choose to send feedback. This covers the website, the browser extension and the package.">
      <section><h2>Your writing</h2><p>It is read and solved on your own device. It is never sent to us or to anyone else.</p></section>
      <section><h2>What is saved, and where</h2><p>To answer in your handwriting, Inkulator keeps a few examples of how you write each symbol. It also remembers your settings, and our own board keeps your drawing. All of it stays in your browser. Press “Forget my handwriting” in the extension to delete the examples.</p></section>
      <section><h2>What the extension can reach</h2><p>It runs by itself only on excalidraw.com and tldraw.com, because it has to read your pen strokes and draw the answers there. On any other page it does nothing until you press its button.</p></section>
      <section><h2>Feedback</h2><p>If you send feedback from this website, we get your message, the page you were on, and a way to reply if you give one. It goes to our private Discord channel, so Discord stores it under its own privacy policy. Nothing is sent until you press Send.</p></section>
      <section><h2>What we don’t have</h2><p>No accounts, no analytics, no advertising, and nothing sold or shared. The company that hosts this website may keep ordinary visit logs, as every web host does. Last changed on 2 January 2027.</p></section>
    </Page>
  );
}
