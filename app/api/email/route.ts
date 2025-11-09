import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { CreateEmailOptions } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// Define the structure of the forwarding rules
// Example: {"from@hoshizukimio.com": "to@example.com"}
const forwardingRules: { [key: string]: string } = JSON.parse(process.env.EMAIL_FORWARDING_RULES || '{}');

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const to = formData.get('to')?.toString();
    const from = formData.get('from')?.toString();
    const subject = formData.get('subject')?.toString();
    const html = formData.get('html')?.toString();
    const text = formData.get('text')?.toString();

    if (!to || !from || !subject || (!html && !text)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Find the destination email from the forwarding rules
    const destinationEmail = forwardingRules[to.toLowerCase()];

    if (!destinationEmail) {
      console.log(`No forwarding rule for ${to}`);
      // Respond with 200 to prevent Resend from retrying
      return NextResponse.json({ message: 'No forwarding rule found.' });
    }

    const emailOptions: CreateEmailOptions = {
      from: `forwarder@hoshizukimio.com`, // This needs to be a verified domain in your Resend account
      to: destinationEmail,
      subject: `Fwd: ${subject}`,
      html: html || '',
      text: text || '',
      replyTo: from,
    };

    const { data, error } = await resend.emails.send(emailOptions);

    if (error) {
      console.error('Error forwarding email:', error);
      return NextResponse.json({ error: 'Failed to forward email' }, { status: 500 });
    }

    console.log('Email forwarded successfully:', data);
    return NextResponse.json({ message: 'Email forwarded successfully' });
  } catch (error) {
    console.error('Error processing request:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
