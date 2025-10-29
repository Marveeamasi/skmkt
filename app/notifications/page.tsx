'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Notification, Message, Offer, Need, Toast, NetworkInformation, NavigatorNetwork } from '@/types/index';
import { IoReturnUpBack } from 'react-icons/io5';
import { GoDotFill } from "react-icons/go";
import moment from 'moment';
import { supabase } from '@/lib/supabase';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useUser } from '@/context/UserContext';
import ToastNote from '@/components/ToastNote';
import Confirm from '@/components/Confirm';
import Link from 'next/link';
import { IoIosRemoveCircleOutline } from 'react-icons/io';
import LogoutBtn from '@/components/LogoutBtn';
import { FaRegUserCircle } from 'react-icons/fa';
import { emailToName, truncateText } from '@/utils/charFormatter';
import ReturnableComponent from '@/components/ReturnableComponent';
import { formattedText } from '@/utils/formattedText';
import { logError } from '@/utils/logError';
import Image from 'next/image';
import { getOnlineUsers } from '@/utils/getOnlineUsers';
import ContractProgress from '@/components/ContractProgress';
import SignedContractBtn from '@/components/SignedContract';
import { MdNotifications } from 'react-icons/md';

export default function NotificationPage() {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || '';
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [newMessageContent, setNewMessageContent] = useState('');
  const [itemDetails, setItemDetails] = useState<Offer | Need | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [clickedMessageId, setClickedMessageId] = useState<string | null>(null);
  const [userEmails, setUserEmails] = useState<{ [key: string]: string }>({});
  const [notificationToDelete, setNotificationToDelete] = useState<string[] | null>(null);
  const [isLoadingDelete, setIsLoadingDelete] = useState<boolean>(false);
  const prevNetworkStatus = useRef<'online' | 'offline'>(
    navigator.onLine ? 'online' : 'offline'
  );
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [isRecipientOnline, setIsRecipientOnline] = useState<boolean>(false);

    useEffect(() => {
    const checkRecipientOnline = async () => {
      if (selectedNotification?.senderid) {
        try {
          const onlineUsers = await getOnlineUsers();
          setIsRecipientOnline(onlineUsers.has(selectedNotification.senderid));
        } catch (error) {
          logError(error, { context: 'Error checking recipient online status' });
          setIsRecipientOnline(false);
        }
      } else {
        setIsRecipientOnline(false);
      }
    };
    checkRecipientOnline();
  }, [selectedNotification?.senderid]);

  // Fetch all notifications for the user
  const { data: notificationsData, error: notificationsError, mutate: mutateNotifications } = useSupabaseQuery<Notification[]>(
    `notifications:user:${currentUserId}`,
    async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('userid', currentUserId)
        .order('createdat', { ascending: false });
      if (error) throw error;
      localStorage.setItem(`notifications_cache_${currentUserId}`, JSON.stringify(data || []));
      return data || [];
    },
    {
      enabled: !!currentUserId && isOnline,
      subscription: { table: 'notifications', event: '*', filter: `userid=eq.${currentUserId}` },
    }
  );

  // Group notifications into threads
  const threadedNotifications = notificationsData?.reduce((acc, notification) => {
    if (notification.type === 'welcome') {
      // Welcome notifications are not threaded
      return [...acc, { notifications: [notification], key: notification.id }];
    }
    // Treat any type other than 'welcome' or 'chat message' as 'others'
    const effectiveType = notification.type === 'chat message' ? 'chat message' : 'others';
    const key = effectiveType === 'others' || effectiveType === 'chat message'
      ? `${effectiveType}-${notification.senderid}-${notification.itemid}`
      : notification.id;
    const existingThread = acc.find(thread => thread.key === key);
    if (existingThread) {
      existingThread.notifications.push(notification);
      existingThread.notifications.sort((a, b) => new Date(b.createdat).getTime() - new Date(a.createdat).getTime());
    } else {
      acc.push({ notifications: [notification], key });
    }
    return acc;
  }, [] as { notifications: Notification[], key: string }[]) || [];

  // Fetch messages for the selected notification if it's a chat message
  const { data: messagesData, error: messagesError, mutate: mutateMessages } = useSupabaseQuery<Message[]>(
    selectedNotification && selectedNotification.type === 'chat message' && selectedNotification.itemid
      ? `messages:notification:${selectedNotification.itemid}`
      : '',
    async () => {
      if (!selectedNotification || selectedNotification.type !== 'chat message' || !selectedNotification.itemid) return [];
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('itemid', selectedNotification.itemid)
        .in('senderid', [currentUserId, selectedNotification.senderid].filter(Boolean))
        .in('receiverid', [currentUserId, selectedNotification.senderid].filter(Boolean))
        .order('createdat', { ascending: true });
      if (error) throw error;
      localStorage.setItem(`messages_cache_${selectedNotification.itemid}`, JSON.stringify(data || []));
      return data || [];
    },
    {
      enabled: !!selectedNotification && selectedNotification.type === 'chat message' && !!selectedNotification.itemid && isOnline,
      subscription: {
        table: 'messages',
        event: '*',
        filter: selectedNotification?.itemid
          ? `itemid=eq.${selectedNotification.itemid},senderid=in.(${currentUserId},${selectedNotification.senderid}),receiverid=in.(${currentUserId},${selectedNotification.senderid})`
          : undefined,
      },
    }
  );

  // Handle network status
  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return nav.connection || nav.mozConnection || nav.webkitConnection || null;
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);

      const currentStatus = !online ? 'offline' : 'online';

      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === 'offline') {
          setToast({ message: 'You are currently offline, please check your internet connection.', type: 'info' });
        } else if (currentStatus === 'online') {
          setToast({ message: 'You are back online!', type: 'info' });
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    const connection = getConnection();
    if (connection) {
      connection.addEventListener('change', updateNetworkStatus);
    }

    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
      if (connection) {
        connection.removeEventListener('change', updateNetworkStatus);
      }
    };
  }, []);

  // Handle offline data for notifications
  useEffect(() => {
    if (notificationsError && !isOnline) {
      try {
        const cachedNotifications = localStorage.getItem(`notifications_cache_${currentUserId}`);
        if (cachedNotifications) {
          setToast({ message: 'Using cached notifications data.', type: 'info' });
          return JSON.parse(cachedNotifications);
        } else {
          setToast({ message: 'Error loading notifications and no cached data available.', type: 'error' });
        }
      } catch (e) {
        logError(e, { context: 'Failed to parse cached notifications:' });
        setToast({ message: 'Error loading cached notifications.', type: 'error' });
      }
    }
  }, [notificationsError, isOnline, currentUserId]);

  // Handle offline data for messages
  useEffect(() => {
    if (messagesError && !isOnline && selectedNotification?.itemid) {
      try {
        const cachedMessages = localStorage.getItem(`messages_cache_${selectedNotification.itemid}`);
        if (cachedMessages) {
          setMessagesList(JSON.parse(cachedMessages));
          setToast({ message: 'Using cached messages data.', type: 'info' });
        } else {
          setToast({ message: 'Error loading messages and no cached data available.', type: 'error' });
        }
      } catch (e) {
        logError(e, { context: 'Failed to parse cached messages:' });
        setToast({ message: 'Error loading cached messages.', type: 'error' });
      }
    }
  }, [messagesError, isOnline, selectedNotification?.itemid]);

  // Fetch item details (Offer or Need) for chat message notifications
  useEffect(() => {
    const fetchItemDetails = async () => {
      if (!selectedNotification || selectedNotification.type !== 'chat message' || !selectedNotification.itemid) {
        setItemDetails(null);
        return;
      }
      try {
        const { data: offerData, error: offerError } = await supabase
          .from('offers')
          .select('*')
          .eq('id', selectedNotification.itemid)
          .single();
        if (offerData && !offerError) {
          setItemDetails(offerData);
          return;
        }

        const { data: needData, error: needError } = await supabase
          .from('needs')
          .select('*')
          .eq('id', selectedNotification.itemid)
          .single();
        if (needData && !needError) {
          setItemDetails(needData);
        } else {
          setItemDetails(null);
        }
      } catch (error) {
        logError(error, { context: 'Error fetching item details:' });
        setToast({ message: 'Error fetching item details.', type: 'error' });
      }
    };
    if (isOnline) {
      fetchItemDetails();
    }
  }, [selectedNotification, isOnline]);

  // Fetch sender email for chat notifications
  useEffect(() => {
    const fetchSenderEmail = async () => {
      if (
        selectedNotification?.type === 'chat message' &&
        selectedNotification.senderid &&
        !userEmails[selectedNotification.senderid] &&
        isOnline
      ) {
        try {
          const { data, error } = await supabase
            .from('users')
            .select('email')
            .eq('id', selectedNotification.senderid)
            .single();
          if (error) throw error;
          if (data?.email) {
            setUserEmails((prev) => ({ ...prev, [String(selectedNotification.senderid)]: data.email }));
          }
        } catch (error) {
          logError(error, { context: 'Error fetching sender email' });
          setToast({ message: 'Error fetching sender email.', type: 'error' });
        }
      }
    };
    fetchSenderEmail();
  }, [selectedNotification, isOnline, userEmails]);

  // Update messages list
  useEffect(() => {
    if (messagesData) {
      setMessagesList(messagesData);
    }
    if (messagesError && isOnline) {
      setToast({ message: 'Error fetching messages.', type: 'error' });
    }
  }, [messagesData, messagesError, isOnline]);

  useEffect(() => {
    // Wait briefly to ensure user context is initialized
    const timer = setTimeout(() => {
      if (!user) {
        router.push('/login?notifications');
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [user, router]);

  // Update notification read status when selected
  useEffect(() => {
    if (selectedNotification && !selectedNotification.isread && isOnline) {
      const updateReadStatus = async () => {
        try {
          const { error } = await supabase
            .from('notifications')
            .update({ isread: true })
            .eq('id', selectedNotification.id);
          if (error) throw error;
          mutateNotifications();
        } catch (error) {
          logError(error, { context: 'Error updating read status' });
          setToast({ message: 'Error updating notification read status.', type: 'error' });
        }
      };
      updateReadStatus();
    }
  }, [selectedNotification, mutateNotifications, isOnline]);

  // Scroll to bottom of chat when new messages are added
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messagesList]);

  // Delete notification thread
  const deleteNotification = async (notificationIds: string[]) => {
    if (!isOnline) {
      setToast({ message: 'You are offline. Notifications cannot be deleted.', type: 'error' });
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setNotificationToDelete(notificationIds);
      return;
    }

    try {
      setIsLoadingDelete(true);
      const { error } = await supabase
        .from('notifications')
        .delete()
        .in('id', notificationIds);
      if (error) throw error;
      mutateNotifications();
      if (selectedNotification && notificationIds.includes(selectedNotification.id)) {
        setSelectedNotification(null);
        setMessagesList([]);
      }
      setToast({ message: 'Notification thread deleted successfully.', type: 'success' });
    } catch (error) {
      logError(error, { context: 'Error deleting notification thread' });
      setToast({ message: 'Error deleting notification thread.', type: 'error' });
    } finally {
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setNotificationToDelete(null);
    }
  };

  // Add new message with optimistic update and create notification
  const addMessage = async (customContent?: string) => {
    if (!isOnline) {
      setToast({ message: 'You are offline. Messages cannot be sent.', type: 'error' });
      return;
    }
    if (!user) {
      setToast({ message: 'Please log in to send messages.', type: 'info' });
      router.push('/login');
      return;
    }
    const contentToSend = customContent || newMessageContent;
    if (!contentToSend.trim() || !selectedNotification || !itemDetails || selectedNotification.type !== 'chat message') {
      setToast({ message: 'Message cannot be empty.', type: 'error' });
      return;
    }

    const parsedType = selectedNotification.message.split(':')[0].trim().toLowerCase() as 'need' | 'offer';

    const newMessage: Omit<Message, 'id'> = {
      senderid: currentUserId,
      receiverid: selectedNotification.senderid || '',
      type: parsedType,
      itemid: selectedNotification.itemid || '',
      content: contentToSend,
      createdat: new Date().toISOString(),
    };

    const tempMessageId = `temp${Date.now()}`;
    const optimisticMessage: Message = { ...newMessage, id: tempMessageId };
    setMessagesList((prev) => [...prev, optimisticMessage]);
    if (!customContent) {
      setNewMessageContent('');
    }

    try {
      const { data: insertedMessage, error: messageError } = await supabase
        .from('messages')
        .insert([newMessage])
        .select()
        .single();
      if (messageError) throw messageError;

      setMessagesList((prev) =>
        prev.map((msg) => (msg.id === tempMessageId ? { ...msg, id: insertedMessage.id } : msg))
      );

      const notification: Omit<Notification, 'id'> = {
        userid: newMessage.receiverid,
        type: 'chat message',
        itemid: newMessage.itemid,
        senderid: currentUserId,
        message: `${newMessage.type}: ${newMessage.content}`,
        isread: false,
        createdat: new Date().toISOString(),
      };

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert([notification]);
      if (notificationError) throw notificationError;

      if (isRecipientOnline === false) {
        const { data: recipientData, error: recipientError } = await supabase
          .from('users')
          .select('email')
          .eq('id', newMessage.receiverid)
          .single();
        if (recipientError) {
          logError(recipientError, { context: 'Error fetching recipient email' });
          setToast({ message: 'Message sent, but failed to fetch recipient email.', type: 'info' });
          throw recipientError;
        }

        const redirectPath = newMessage.type === 'need' ? `/need/${newMessage.itemid}` : `/offer/${newMessage.itemid}`;
        const emailText = `You have a new message from ${emailToName(user?.email || 'Someone')} regarding the ${newMessage.type} "${itemDetails?.title || 'item'}": "${contentToSend}". View it at ${process.env.NEXT_PUBLIC_APP_URL}${redirectPath}.`;
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h1>New Message Notification</h1>
            <p>You have a new message from <strong>${emailToName(user?.email || 'Someone')}</strong> regarding the ${newMessage.type} "<strong>${itemDetails?.title || 'item'}</strong>":</p>
            <p>"${contentToSend}"</p>
            <p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL}${redirectPath}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                View Message
              </a>
            </p>
            <p>Best regards,<br>SkwerMkt Team</p>
          </div>
          `;

        try {
          const response = await fetch('/api/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: recipientData.email,
              subject: `New Message Regarding ${newMessage.type === 'need' ? 'Need' : 'Offer'}: ${itemDetails?.title || 'Item'}`,
              text: emailText,
              html: emailHtml,
            }),
          });

          if (!response.ok) {
            logError(response.statusText, { context: 'Failed to send email' });
            setToast({ message: 'Message sent, but user is offline.', type: 'info' });
          }
        } catch (emailError) {
          logError(emailError, { context: 'Error sending email' });
          setToast({ message: 'Message sent, but user is offline.', type: 'info' });
        }
      }

      mutateMessages();
    } catch (error) {
      logError(error, { context: 'Error sending message or creating notification' });
      setMessagesList((prev) => prev.filter((m) => m.id !== tempMessageId));
      setToast({ message: 'Error sending message.', type: 'error' });
    }
  };

  // Delete message
  const deleteMessage = async (messageId: string) => {
    if (!isOnline) {
      setToast({ message: 'You are offline. Messages cannot be deleted.', type: 'error' });
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setNotificationToDelete([messageId]);
      return;
    }

    setMessagesList((prev) => prev.filter((m) => m.id !== messageId));
    try {
      setIsLoadingDelete(true);
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);
      if (error) throw error;
      mutateMessages();
      setToast({ message: 'Message deleted successfully.', type: 'success' });
    } catch (error) {
      logError(error, { context: 'Error deleting message' });
      mutateMessages();
      setToast({ message: 'Error deleting message.', type: 'error' });
    } finally {
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setNotificationToDelete(null);
    }
  };

  if (!notificationsData) {
    return (
      <ReturnableComponent />
    )
  }

  const ChatActions = () => {
  if (
    !selectedNotification?.itemid ||
    !selectedNotification?.senderid ||
    !itemDetails ||
    typeof itemDetails.price !== 'number'
  ) {
    return null; // Only hide buttons, not the whole page
  }

  const parsedType = selectedNotification.message
    .split(':')[0]
    .trim()
    .toLowerCase() as 'offer' | 'need';

  const itemType = 'offer' in itemDetails ? 'offer' : 'need';

  const buyerId = itemType === 'offer' ? currentUserId : selectedNotification.senderid;
  const sellerId = itemType === 'offer' ? selectedNotification.senderid : currentUserId;

  return (
    <div className='flex items-center justify-between gap-5'>
      <ContractProgress
        itemId={selectedNotification.itemid}
        buyerId={buyerId}
        sellerId={sellerId}
      />

      <SignedContractBtn
        itemId={selectedNotification.itemid}
        itemType={parsedType}
        itemTitle={itemDetails.title}
        price={itemDetails.price}
        currency={'NGN'}
        otherUserId={selectedNotification.senderid}
        setToast={setToast}
        onStepUpdate={() => mutateMessages?.()}
      />
    </div>
  );
};

  return (
    <div className="min-h-screen bg-[var(--white)]">
      <ToastNote toast={toast} setToast={setToast} />
      <div className='flex items-center justify-center max-w-7xl mx-auto px-5 max-sm:px-0 py-2'>
        <div className='flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]'>
          <span className='flex items-center text-[var(--black)] font-semibold'> Skwer<Image width={30} height={30} src={'/logo.svg'} alt='logo' /></span>          <span className='flex items-center gap-2 md:gap-5'>
            <p className='text-sm font-light flex items-center gap-1 text-[var(--dark)]'>{user?.email && <FaRegUserCircle className='text-lg text-[var(--primary)]' />} {truncateText(emailToName(user?.email ?? ''), 8)}</p>
            <LogoutBtn setToast={setToast} redirect={"notifications"} />
          </span>
        </div>
      </div>
      {/* Sticky Header */}
      <div className="max-w-7xl mx-auto px-5 pt-10 pb-5 sticky top-0 z-10 bg-[var(--white)] text-lg flex items-center justify-between flex-wrap gap-2">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm text-[var(--black)] hover:text-[var(--primary)] transition-colors"
          aria-label="Go back"
        >
          <IoReturnUpBack size={20} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2 text-lg font-poppins">
          <MdNotifications className="text-[var(--primary)]" />
          <span className="text-[var(--black)]">Notifications</span>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-5 pb-10 flex max-md:flex-col gap-5">
        {/* Notification List Section */}
        <section className="md:max-w-[400px] w-full bg-[var(--white)] h-fit p-6 px-0">
          <h2 className="text-lg border-b border-[var(--light)] font-semibold pb-2 font-poppins text-[var(--primary)]">
            Notifications ({threadedNotifications.length})
          </h2>
          <ul className="list-none p-4 px-0 max-sm:max-h-[500px] max-h-[700px] w-full overflow-y-auto">
            {threadedNotifications.map((thread) => {
              const latestNotification = thread.notifications[0];
              const isThreadUnread = thread.notifications.some(n => !n.isread);
              return (
                <li
                  key={thread.key}
                  onClick={() => setSelectedNotification(latestNotification)}
                  className={`p-4 mb-2 rounded-lg w-full cursor-pointer relative hover:bg-[var(--light)] transition-colors ${selectedNotification?.id === latestNotification.id ? 'bg-[var(--light)]' : ''
                    } ${isThreadUnread ? 'bg-[var(--secondary)]' : ''}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <GoDotFill className={`text-[var(--primary)] ${isThreadUnread ? '' : 'hidden'}`} />
                      <div>
                        <p className="text-sm font-medium text-[var(--black)] truncate max-w-[200px]">
                          {latestNotification.message} {thread.notifications.length > 1 && <span className="text-xs text-[var(--primary)]">({thread.notifications.length})</span>}
                        </p>
                        <p className="text-xs text-[var(--dark)]">
                          {moment(latestNotification.createdat).fromNow()}
                        </p>
                      </div>
                    </div>
                    <IoIosRemoveCircleOutline
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(thread.notifications.map(n => n.id));
                      }}
                      className="text-[var(--dark)] text-2xl absolute top-[-10px] left-0 hover:text-3xl transition-colors"
                      aria-label="Delete notification thread"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Notification Message Section */}
        <section
          className={`${selectedNotification ? 'block' : 'hidden'
            } md:block md:flex-1 bg-[var(--white)] rounded-lg border border-[var(--light)] p-6 fixed md:static inset-0 z-20 h-screen md:h-fit max-w-screen md:max-h-[600px] overflow-y-auto`}
        >
          <div className="md:hidden flex items-center justify-between mb-4">
            <button
              onClick={() => setSelectedNotification(null)}
              className="flex items-center gap-2 text-sm text-[var(--black)] hover:text-[var(--primary)] transition-colors"
              aria-label="Go back"
            >
              <IoReturnUpBack size={20} />
              <span>Lists</span>
            </button>
          </div>
          {selectedNotification ? (
            selectedNotification.type === 'chat message' && itemDetails ? (
              <>
                <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">
                  Messages from <a href={`mailto:${userEmails[String(selectedNotification.senderid)] || ''}`} className="text-[var(--primary)] hover:underline">{emailToName(userEmails[String(selectedNotification.senderid)] || 'Loading...')}</a>
                </h2>
                <div
                  ref={chatContainerRef}
                  className="max-h-[400px] overflow-y-auto p-4 bg-[var(--light)] rounded-lg"
                >
                  {messagesList.length > 0 ? (
                    messagesList.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.senderid === currentUserId ? 'justify-end' : 'justify-start'
                          } mb-4 animate-fade-in`}
                        onClick={() =>
                          setClickedMessageId((prev) => (prev === message.id ? null : message.id))
                        }
                      >
                        <div
                          className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${message.senderid === currentUserId
                            ? 'bg-[var(--primary)] text-[var(--white)]'
                            : 'bg-[var(--light-gray)] text-[var(--black)]'
                            }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          <div className="flex justify-between items-center mt-1">
                            <small className="text-xs opacity-70">
                              {moment(message.createdat).fromNow()}
                            </small>
                            {message.senderid === currentUserId && clickedMessageId === message.id && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteMessage(message.id);
                                  setClickedMessageId(null);
                                }}
                                className="text-[10px] text-[var(--white)] bg-[var(--light)] hover:bg-[var(--accent)] px-2 py-1 rounded-full transition-colors"
                                aria-label="Delete message"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-[var(--black)]">
                      <p>All chats have been deleted</p>
                    </div>
                  )}
                </div>
                <div className="sticky bottom-0 bg-[var(--white)] pt-4 flex flex-col gap-5">
                 <ChatActions />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newMessageContent}
                      onChange={(e) => setNewMessageContent(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 p-3 py-2 border w-full border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                      aria-label="Type a message"
                    />
                    <button
                      onClick={() => addMessage()}
                      disabled={!newMessageContent.trim()}
                      className="bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-full border border-[var(--light)] disabled:cursor-not-allowed transition-all"
                      aria-label="Send message"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold font-poppins text-[var(--primary)] mb-4">
                  Notification Details
                </h2>
                <div className="bg-[var(--light)] p-4 rounded-lg">
                  <p className="text-sm font-medium text-[var(--black)]">
                    <span className="font-semibold">From: </span>
                    {selectedNotification.type === 'welcome' ? 'skwermkt' : userEmails[String(selectedNotification.senderid)]}
                  </p>
                  <div className="text-sm mt-2">
                    {selectedNotification.type !== 'welcome' && selectedNotification.type !== 'chat message' ? (
                      <Link
                        href={
                          selectedNotification.itemtype === 'offer'
                            ? `/offer/${selectedNotification.itemid}`
                            : `/need/${selectedNotification.itemid}`
                        }
                        className="text-[var(--primary)] hover:underline"
                      >
                        {selectedNotification.message}
                      </Link>
                    ) : (
                      formattedText(selectedNotification.message)
                    )}
                  </div>
                  <p className="text-xs text-[var(--secondary)] mt-2">
                    {moment(selectedNotification.createdat).format('MMMM Do YYYY, h:mm:ss a')}
                  </p>
                </div>
              </>
            )
          ) : (
            <div className="text-center py-8 text-[var(--black)]">
              <p>Select a notification to view details</p>
            </div>
          )}
        </section>
      </main>
      <Confirm
        isOpen={isConfirm}
        message={notificationToDelete && messagesList.some((m) => m.id === notificationToDelete[0]) ? "Are you sure you want to delete this message?" : "Are you sure you want to delete this notification thread?"}
        onCancel={() => {
          setIsConfirm(false);
          setNotificationToDelete(null);
        }}
        loading={isLoadingDelete}
        onContinue={() => {
          if (notificationToDelete && messagesList.some((m) => m.id === notificationToDelete[0])) {
            deleteMessage(notificationToDelete[0]);
          } else {
            deleteNotification(notificationToDelete!);
          }
        }}
      />
    </div>
  );
}