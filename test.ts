import { useUserPresence } from '@/hooks/useUserPresence';

const isRecipientOnline = useUserPresence(offer?.vendorid);

if (isRecipientOnline === false) {
  const { data: recipientData, error: recipientError } = await supabase
    .from('users')
    .select('email')
    .eq('id', newMessage.receiverid)
    .single();
  if (recipientError) {
    logError(recipientError, { context: 'fetch recipient email in addMessage', recipientId: newMessage.receiverid });
    throw recipientError;
  }

  const emailText = `You have a new message from ${emailToName(user?.email || 'Someone')} regarding the offer "${offer.title}": "${contentToSend}". View it at ${process.env.NEXT_PUBLIC_APP_URL}/offer/${offer.id}.`;
  const emailHtml = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h1>New Message Notification</h1>
      <p>You have a new message from <strong>${emailToName(user?.email || 'Someone')}</strong> regarding the offer "<strong>${offer.title}</strong>":</p>
      <p>"${contentToSend}"</p>
      <p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/offer/${offer.id}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
          View Message
        </a>
      </p>
      <p>Best regards,<br>SkwerMkt Team</p>
    </div>
  `;

  try {
    await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: recipientData.email,
        subject: `New Message Regarding Offer: ${offer.title}`,
        text: emailText,
        html: emailHtml,
      }),
    });
  } catch (emailError) {
    logError(emailError, { context: 'send-email in addMessage', recipientId: newMessage.receiverid });
    setToast({ message: 'Message sent, but user is offline.', type: 'info' });
  }
}