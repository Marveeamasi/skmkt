"use client";
import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
  Offer,
  Media,
  Comment,
  Category,
  Message,
  Notification,
  Toast,
  NetworkInformation,
  NavigatorNetwork,
} from "@/types/index";
import { GoDotFill } from "react-icons/go";
import { IoPricetagOutline, IoReturnUpBack } from "react-icons/io5";
import { IoIosRemoveCircleOutline } from "react-icons/io";
import { FaPlus, FaRegUserCircle } from "react-icons/fa";
import moment from "moment";
import { supabase } from "@/lib/supabase";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useUser } from "@/context/UserContext";
import ToastNote from "@/components/ToastNote";
import { emailToName, formatNumber, truncateText } from "@/utils/charFormatter";
import LogoutBtn from "@/components/LogoutBtn";
import { PiSealCheckBold, PiSealCheckFill } from "react-icons/pi";
import Confirm from "@/components/Confirm";
import { NotificationIcon } from "@/components/NotificationIcon";
import ReturnableComponent from "@/components/ReturnableComponent";
import Dropdown from "@/components/DropDown";
import { BsHandThumbsDown, BsHandThumbsDownFill } from "react-icons/bs";
import { processVideo } from "@/utils/videoUtils";
import Link from "next/link";
import PremiumOfferBtn from "@/components/PremiumOfferBtn";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { logError } from "@/utils/logError";
import { getOnlineUsers } from "@/utils/getOnlineUsers";
import { checkAndUpdateCategory } from "@/utils/catCheck";
import { convertPrice } from "@/utils/currencyConverter";
import SupportButton from "@/components/SupportButton";
import ContractProgress from "@/components/ContractProgress";
import SignedContractBtn from "@/components/SignedContract";
import GroupBuyBtn from "@/components/GroupBuyBtn";
import BalanceDisplay from "@/components/DisplayBalance";

export default function OfferPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, getUserInteraction } = useUser();
  const currentUserId = user?.id || "";
  const [offer, setOffer] = useState<Offer | null>(null);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [newComment, setNewComment] = useState("");
  const [newMessageContent, setNewMessageContent] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editedOffer, setEditedOffer] = useState<Partial<Offer> | null>(null);
  const [mediaFiles, setMediaFiles] = useState<{
    [key: number]: { file: File; oldUrl: string | null } | null;
  }>({});
  const [mediaPreviews, setMediaPreviews] = useState<{ [key: number]: string }>(
    {}
  );
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isLoading, setIsLoading] = useState(false);
  const [clickedMessageId, setClickedMessageId] = useState<string | null>(null);
  const [clickedCommentId, setClickedCommentId] = useState<string | null>(null);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [isLoadingDelete, setIsLoadingDelete] = useState<boolean>(false);
  const [vendorTitle, setVendorTitle] = useState<string>("Loading...");
  const [userEmails, setUserEmails] = useState<{ [key: string]: string }>({});
  const prevNetworkStatus = useRef<"online" | "offline">(
    navigator.onLine ? "online" : "offline"
  );
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const audioDisapproveRef = useRef<HTMLAudioElement>(null);
  const audioApproveRef = useRef<HTMLAudioElement>(null);
  const [tagsText, setTagsText] = useState(editedOffer?.tags?.join(", ") || "");
  const [category, setCategory] = useState<Category | null>(null);
  const [isProcessingVideo, setIsProcessingVideo] = useState<{
    index: number;
    value: boolean;
  }>({ index: -1, value: false });
  const [showTypePopup, setShowTypePopup] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [displayPrice, setDisplayPrice] = useState<string>("");

  useEffect(() => {
    const updatePrices = async () => {
      const price = await convertPrice(offer?.price ?? 0, user?.country);
      setDisplayPrice(price);
    };
    if (offer) {
      updatePrices();
    }
  }, [offer?.price, offer, user?.country]);

  useEffect(() => {
    if (category !== null) {
      setEditedOffer((prev) => ({ ...prev, category }));
    }
  }, [category]);

  // Fetch offer from Supabase
  const { data: offerData, error: offerError } = useSupabaseQuery<Offer>(
    `offer:${id}`,
    async () => {
      const { data, error } = await supabase
        .from("offers")
        .select("*,old_price")
        .eq("id", id)
        .single();
      if (error) throw error;
      localStorage.setItem(`offer_cache_${id}`, JSON.stringify(data));
      return data;
    },
    {
      enabled: !!id && isOnline,
      subscription: { table: "offers", event: "UPDATE", filter: `id=eq.${id}` },
    }
  );

  // Fetch comments from Supabase
  const {
    data: commentsData,
    error: commentsError,
    mutate: mutateComments,
  } = useSupabaseQuery<Comment[]>(
    `comments:offer:${id}`,
    async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("offerid", id)
        .order("createdat", { ascending: true });
      if (error) throw error;
      localStorage.setItem(`comments_cache_${id}`, JSON.stringify(data || []));
      return data || [];
    },
    {
      enabled: !!id && isOnline,
      subscription: {
        table: "comments",
        event: "*",
        filter: `offerid=eq.${id}`,
      },
    }
  );

  // MODIFIED: Update category handling to include is_service
  const handleCategorySelect = (category: string, is_service?: boolean) => {
    setCategory(category as Category);
    setEditedOffer((prev) => ({
      ...prev,
      category,
      is_service: is_service ?? null,
    }));
    setShowTypePopup(false); // ADDED: Hide popup when selecting from dropdown
  };

  // ADDED: Handle custom category input
  const handleCategoryInputChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    setCategory(value as Category);
    setEditedOffer((prev) => ({ ...prev, category: value, is_service: null }));
    setShowTypePopup(!!value); // Show popup when typing
  };

  // ADDED: Handle service/product selection
  const handleTypeSelect = (is_service: boolean) => {
    setEditedOffer((prev) => ({ ...prev, is_service }));
    setShowTypePopup(false);
  };

  // Fetch messages from Supabase
  const {
    data: messagesData,
    error: messagesError,
    mutate: mutateMessages,
  } = useSupabaseQuery<Message[]>(
    `messages:offer:${id}`,
    async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("type", "offer")
        .eq("itemid", id)
        .in("senderid", [currentUserId, offer?.vendorid].filter(Boolean))
        .in("receiverid", [currentUserId, offer?.vendorid].filter(Boolean))
        .order("createdat", { ascending: true });
      if (error) throw error;
      localStorage.setItem(`messages_cache_${id}`, JSON.stringify(data || []));
      return data || [];
    },
    {
      enabled: !!offer && isOnline,
      subscription: {
        table: "messages",
        event: "*",
        filter: `type=eq.offer,itemid=eq.${id},senderid=in.(${currentUserId},${offer?.vendorid}),receiverid=in.(${currentUserId},${offer?.vendorid})`,
      },
    }
  );

  // Fetch vendor email
  useEffect(() => {
    if (offer?.vendorid) {
      const fetchVendorTitle = async () => {
        try {
          const { data, error } = await supabase
            .from("users")
            .select("title")
            .eq("id", offer.vendorid)
            .single();
          if (error) throw error;
          setVendorTitle(data.title);
        } catch (error) {
          logError(error, { context: "Error fetching vendor title:" });
          setToast({ message: "Error fetching title.", type: "error" });
        }
      };
      fetchVendorTitle();
    }
  }, [offer?.vendorid]);

  // Handle network status
  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return (
        nav.connection || nav.mozConnection || nav.webkitConnection || null
      );
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);

      const currentStatus = !online ? "offline" : "online";

      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === "offline") {
          setToast({
            message:
              "You are currently offline, please check your internet connection.",
            type: "info",
          });
        } else if (currentStatus === "online") {
          setToast({ message: "You are back online!", type: "info" });
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);
    const connection = getConnection();
    if (connection) {
      connection.addEventListener("change", updateNetworkStatus);
    }

    return () => {
      window.removeEventListener("online", updateNetworkStatus);
      window.removeEventListener("offline", updateNetworkStatus);
      if (connection) {
        connection.removeEventListener("change", updateNetworkStatus);
      }
    };
  }, []);

  // Handle offline data
  useEffect(() => {
    if (offerError && isOnline) {
      try {
        const cachedOffer = localStorage.getItem(`offer_cache_${id}`);
        if (cachedOffer) {
          setOffer(JSON.parse(cachedOffer));
          setEditedOffer(JSON.parse(cachedOffer));
          setToast({ message: "Using cached offer data.", type: "info" });
        } else {
          setToast({
            message: "Error loading offer and no cached data available.",
            type: "error",
          });
        }
      } catch (e) {
        logError(e, { context: "Failed to parse cached offer:" });
        setToast({ message: "Error loading cached data.", type: "error" });
      }
    }
  }, [offerError, isOnline, id]);

  useEffect(() => {
    if (commentsError && isOnline) {
      try {
        const cachedComments = localStorage.getItem(`comments_cache_${id}`);
        if (cachedComments) {
          setCommentsList(JSON.parse(cachedComments));
          setToast({ message: "Using cached comments data.", type: "info" });
        } else {
          setToast({
            message: "Error loading comments and no cached data available.",
            type: "error",
          });
        }
      } catch (e) {
        logError(e, { context: "Failed to parse cached comments:" });
        setToast({ message: "Error loading cached comments.", type: "error" });
      }
    }
  }, [commentsError, isOnline, id]);

  useEffect(() => {
    if (messagesError && isOnline) {
      try {
        const cachedMessages = localStorage.getItem(`messages_cache_${id}`);
        if (cachedMessages) {
          setMessagesList(JSON.parse(cachedMessages));
          setToast({ message: "Using cached messages data.", type: "info" });
        } else {
          setToast({
            message: "Error loading messages and no cached data available.",
            type: "error",
          });
        }
      } catch (e) {
        logError(e, { context: "Failed to parse cached messages" });
        setToast({ message: "Error loading cached messages.", type: "error" });
      }
    }
  }, [messagesError, isOnline, id]);

  // Update state when data is fetched
  useEffect(() => {
    if (offerData) {
      setOffer(offerData);
      setEditedOffer({ ...offerData });
    }
    if (offerError && isOnline) {
      setToast({ message: "Error fetching offer.", type: "error" });
    }
  }, [offerData, offerError, isOnline]);

  useEffect(() => {
    if (commentsData) {
      setCommentsList(commentsData);

      // Fetch emails for unique user IDs in comments
      const fetchCommentUserEmails = async () => {
        try {
          const uniqueUserIds = [
            ...new Set(commentsData.map((comment) => comment.userid)),
          ];
          if (uniqueUserIds.length === 0) return;

          const { data, error } = await supabase
            .from("users")
            .select("id, email")
            .in("id", uniqueUserIds);

          if (error) throw error;

          const emailMap = data.reduce((acc, user) => {
            acc[user.id] = user.email;
            return acc;
          }, {} as { [key: string]: string });

          setUserEmails(emailMap);
        } catch (error) {
          logError(error, { context: "Error fetching comment user emails" });
          setToast({
            message: "Error occured while getting comments.",
            type: "error",
          });
        }
      };

      fetchCommentUserEmails();
    }
    if (commentsError && isOnline) {
      setToast({
        message: "Error occured while getting comments",
        type: "error",
      });
    }
  }, [commentsData, commentsError, isOnline]);

  useEffect(() => {
    if (messagesData) {
      setMessagesList(messagesData);
    }
    if (messagesError && isOnline) {
      setToast({ message: "Error fetching messages.", type: "error" });
    }
  }, [messagesData, messagesError, isOnline]);

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [messagesList]);

  useEffect(() => {
    if (editedOffer?.tags) {
      setTagsText(editedOffer.tags.join(", "));
    }
  }, [editedOffer?.tags]);

  // Dynamic message suggestions
  const suggestions = offer
    ? [
        `Hi, I'm interested in your "${offer.title}". Can we discuss the details?`,
        `Hello! This ${offer.category} offer looks great. What's the availability in ${offer.location}?`,
        `Greetings, I'd like to inquire about "${offer.title}" priced at ${displayPrice} ${offer.priceunit}. Let's chat!`,
      ]
    : [];

  // Handle approval
  const handleApproval = async () => {
    rateLimitThis(1, 3000, `approving offer`);
    if (!isOnline) {
      setToast({
        message: "You are offline. Approvals cannot be updated.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to approve offers.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    if (!offer) return;
    const hasApproved = offer.approvals?.includes(currentUserId) || false;
    const hasDisapproved = offer.disapprovals?.includes(currentUserId) || false;
    const updatedApprovals = hasApproved
      ? offer.approvals?.filter((uid) => uid !== currentUserId) || []
      : [...(offer.approvals || []), currentUserId];
    const updatedDisapprovals = hasDisapproved
      ? offer.disapprovals?.filter((uid) => uid !== currentUserId) || []
      : offer.disapprovals || [];

    setOffer((prev) =>
      prev
        ? {
            ...prev,
            approvals: updatedApprovals,
            disapprovals: updatedDisapprovals,
          }
        : prev
    );

    try {
      const { error } = await supabase
        .from("offers")
        .update({
          approvals: updatedApprovals,
          disapprovals: updatedDisapprovals,
        })
        .eq("id", offer.id);
      if (error) throw error;
      if (audioApproveRef.current && !hasApproved) {
        audioApproveRef.current.currentTime = 0;
        audioApproveRef.current
          .play()
          .catch((e) => logError(e, { context: "Sound play error" }));
      }
      setToast({
        message: hasApproved ? "Approval removed." : "Offer approved.",
        type: "success",
      });
    } catch (error) {
      logError(error, { context: "Error updating approvals" });
      setOffer((prev) =>
        prev
          ? {
              ...prev,
              approvals: offer.approvals,
              disapprovals: offer.disapprovals,
            }
          : prev
      );
      setToast({ message: "Error updating approval.", type: "error" });
    }
  };

  // Handle disapproval
  const handleDisapproval = async () => {
    rateLimitThis(1, 3000, `disapproving offer`);
    if (!isOnline) {
      setToast({
        message: "You are offline. Disapprovals cannot be updated.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({
        message: "Please log in to disapprove offers.",
        type: "info",
      });
      router.push("/login?offer=" + id);
      return;
    }
    if (!offer) return;
    const hasDisapproved = offer.disapprovals?.includes(currentUserId) || false;
    const hasApproved = offer.approvals?.includes(currentUserId) || false;
    const updatedDisapprovals = hasDisapproved
      ? offer.disapprovals?.filter((uid) => uid !== currentUserId) || []
      : [...(offer.disapprovals || []), currentUserId];
    const updatedApprovals = hasApproved
      ? offer.approvals?.filter((uid) => uid !== currentUserId) || []
      : offer.approvals || [];

    setOffer((prev) =>
      prev
        ? {
            ...prev,
            disapprovals: updatedDisapprovals,
            approvals: updatedApprovals,
          }
        : prev
    );

    try {
      const { error } = await supabase
        .from("offers")
        .update({
          disapprovals: updatedDisapprovals,
          approvals: updatedApprovals,
        })
        .eq("id", offer.id);
      if (error) throw error;
      if (audioDisapproveRef.current && !hasDisapproved) {
        audioDisapproveRef.current.currentTime = 0;
        audioDisapproveRef.current
          .play()
          .catch((e) => logError(e, { context: "Sound play error:" }));
      }
      setToast({
        message: hasDisapproved ? "Disapproval removed." : "Offer disapproved.",
        type: "success",
      });
    } catch (error) {
      logError(error, { context: "Error updating disapprovals" });
      setOffer((prev) =>
        prev
          ? {
              ...prev,
              disapprovals: offer.disapprovals,
              approvals: offer.approvals,
            }
          : prev
      );
      setToast({ message: "Error updating disapproval.", type: "error" });
    }
  };

  // Add comment
  const addComment = async () => {
    if (!isOnline) {
      setToast({
        message: "You are offline. Comments cannot be added.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to add comments.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    if (!newComment.trim() || !offer) {
      setToast({ message: "Comment cannot be empty.", type: "error" });
      return;
    }

    const newCommentObj: Omit<Comment, "id"> = {
      offerid: offer.id,
      userid: currentUserId,
      comment: newComment,
      createdat: new Date().toISOString(),
    };

    const tempCommentId = `temp${Date.now()}`;
    const optimisticComment: Comment = { ...newCommentObj, id: tempCommentId };
    setCommentsList((prev) => [...prev, optimisticComment]);
    setOffer((prev) =>
      prev ? { ...prev, commentlength: (prev.commentlength || 0) + 1 } : prev
    );
    setNewComment("");

    try {
      const { data: insertedComment, error: commentError } = await supabase
        .from("comments")
        .insert([newCommentObj])
        .select()
        .single();
      if (commentError) throw commentError;

      setCommentsList((prev) =>
        prev.map((cmt) =>
          cmt.id === tempCommentId ? { ...cmt, id: insertedComment.id } : cmt
        )
      );

      const { error: rpcError } = await supabase.rpc(
        "increment_comment_length",
        { offer_id: offer.id }
      );
      if (rpcError) throw rpcError;

      mutateComments();
      setToast({ message: "Comment added successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error adding comment" });
      setCommentsList((prev) => prev.filter((c) => c.id !== tempCommentId));
      setOffer((prev) =>
        prev ? { ...prev, commentlength: offer.commentlength } : prev
      );
      setToast({ message: "Error adding comment.", type: "error" });
    }
  };

  // Delete comment
  const deleteComment = async (commentId: string) => {
    if (!isOnline) {
      setToast({
        message: "You are offline. Comments cannot be deleted.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to delete comments.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setCommentToDelete(commentId);
      return;
    }

    setCommentsList((prev) => prev.filter((c) => c.id !== commentId));
    setOffer((prev) =>
      prev ? { ...prev, commentlength: (prev.commentlength || 0) - 1 } : prev
    );

    try {
      setIsLoadingDelete(true);
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);
      if (error) throw error;

      const { error: rpcError } = await supabase.rpc(
        "decrement_comment_length",
        { offer_id: offer?.id }
      );
      if (rpcError) throw rpcError;

      mutateComments();
      setToast({ message: "Comment deleted successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error deleting comment" });
      setCommentsList((prev) => [
        ...prev,
        commentsList.find((c) => c.id === commentId)!,
      ]);
      setOffer((prev) =>
        prev ? { ...prev, commentlength: prev.commentlength } : prev
      );
      setToast({ message: "Error deleting comment.", type: "error" });
    } finally {
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setCommentToDelete(null);
    }
  };

  // Add new message
  const addMessage = async (customContent?: string) => {
    if (!isOnline) {
      setToast({
        message: "You are offline. Messages cannot be sent.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to send messages.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    const contentToSend = customContent || newMessageContent;
    if (!contentToSend.trim() || !offer) {
      setToast({ message: "Message cannot be empty.", type: "error" });
      return;
    }

    const newMessage: Omit<Message, "id"> = {
      senderid: currentUserId,
      receiverid:
        offer.vendorid === currentUserId ? "customer1" : offer.vendorid,
      type: "offer",
      itemid: offer.id,
      content: contentToSend,
      createdat: new Date().toISOString(),
    };

    const tempMessageId = `temp${Date.now()}`;
    const optimisticMessage: Message = { ...newMessage, id: tempMessageId };
    setMessagesList((prev) => [...prev, optimisticMessage]);
    if (!customContent) {
      setNewMessageContent("");
    }

    try {
      const { data: insertedMessage, error: messageError } = await supabase
        .from("messages")
        .insert([newMessage])
        .select()
        .single();
      if (messageError) throw messageError;

      setMessagesList((prev) =>
        prev.map((msg) =>
          msg.id === tempMessageId ? { ...msg, id: insertedMessage.id } : msg
        )
      );

      const notification: Omit<Notification, "id"> = {
        userid: newMessage.receiverid,
        type: "chat message",
        itemid: offer.id,
        senderid: currentUserId,
        message: `${newMessage.type}: ${newMessage.content}`,
        isread: false,
        createdat: new Date().toISOString(),
      };

      const { error: notificationError } = await supabase
        .from("notifications")
        .insert([notification]);
      if (notificationError) throw notificationError;

      let onlineUsers: Set<string>;
      try {
        onlineUsers = await getOnlineUsers();
      } catch (error) {
        logError(error, {
          context: "Error fetching online users in addMessage",
        });
        onlineUsers = new Set(); // Fallback to empty set
      }

      if (!onlineUsers.has(newMessage.receiverid)) {
        const { data: recipientData, error: recipientError } = await supabase
          .from("users")
          .select("email")
          .eq("id", newMessage.receiverid)
          .single();
        if (recipientError) {
          throw recipientError;
        }

        const emailText = `You have a new message from ${emailToName(
          user?.email || "Someone"
        )} regarding the offer "${
          offer.title
        }": "${contentToSend}". View it at ${
          process.env.NEXT_PUBLIC_APP_URL
        }/notifications.`;
        const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1>New Message Notification</h1>
          <p>You have a new message from <strong>${emailToName(
            user?.email || "Someone"
          )}</strong> regarding the offer "<strong>${offer.title}</strong>":</p>
          <p>"${contentToSend}"</p>
          <p>
            <a href="${
              process.env.NEXT_PUBLIC_APP_URL
            }/notifications" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
              View Message
            </a>
          </p>
          <p>Best regards,<br>SkwerMkt Team</p>
        </div>
      `;

        try {
          await fetch("/api/send-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              to: recipientData.email,
              subject: `New Message Regarding Offer: ${offer.title}`,
              text: emailText,
              html: emailHtml,
            }),
          });
        } catch (emailError) {
          logError(emailError, { context: `add message` });
          setToast({
            message: "Message sent, but user is offline.",
            type: "info",
          });
        }
      }

      mutateMessages();
    } catch (error) {
      logError(error, {
        context: "Error sending message or creating notification",
      });
      setMessagesList((prev) => prev.filter((m) => m.id !== tempMessageId));
      setToast({ message: "Error sending message.", type: "error" });
    }
  };

  // Delete message
  const deleteMessage = async (messageId: string) => {
    if (!isOnline) {
      setToast({
        message: "You are offline. Messages cannot be deleted.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to delete messages.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setMessageToDelete(messageId);
      return;
    }
    setMessagesList((prev) => prev.filter((m) => m.id !== messageId));
    try {
      setIsLoadingDelete(true);
      const { error } = await supabase
        .from("messages")
        .delete()
        .eq("id", messageId);
      if (error) throw error;
      mutateMessages();
      setToast({ message: "Message deleted successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error deleting message" });
      setMessagesList((prev) => [
        ...prev,
        messagesList.find((m) => m.id === messageId)!,
      ]);
      setToast({ message: "Error deleting message.", type: "error" });
    } finally {
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setMessageToDelete(null);
    }
  };

  const createNotifications = async (
    itemId: string,
    itemTitle: string,
    itemType: "offer" | "need",
    action: "created" | "updated",
    offerCategory: string,
    offerTags: string[],
    offerLocation: string
  ) => {
    try {
      // Fetch the current user's loyalists and premium status
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("loyalists, ispremium")
        .eq("id", user?.id)
        .single();
      if (userError) throw userError;

      const loyalists = userData?.loyalists || [];
      let targetUsers: string[] = [...loyalists];

      // Query user_insights for matching users by category
      const { data: matchedUsersByCategory, error: categoryError } =
        await supabase
          .from("user_insights")
          .select("user_id")
          .eq("recent_category", offerCategory)
          .neq("user_id", user?.id);
      if (categoryError) {
        logError(categoryError, {
          context: "Error fetching users by category",
        });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      // Query user_insights for matching users by tags
      const { data: matchedUsersByTags, error: tagsError } = await supabase
        .from("user_insights")
        .select("user_id")
        .contains("recent_tags", offerTags)
        .neq("user_id", user?.id);
      if (tagsError) {
        logError(tagsError, { context: "Error fetching users by tags" });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      // Query user_insights for matching users by location
      const { data: matchedUsersByLocation, error: locationError } =
        await supabase
          .from("user_insights")
          .select("user_id")
          .ilike("recent_location", `%${offerLocation.toLowerCase()}%`)
          .neq("user_id", user?.id);
      if (locationError) {
        logError(locationError, {
          context: "Error fetching users by location",
        });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      // Combine unique user IDs from category, tags, location, and loyalists
      const matchedUserIds = [
        ...(matchedUsersByCategory?.map((u) => u.user_id) || []),
        ...(matchedUsersByTags?.map((u) => u.user_id) || []),
        ...(matchedUsersByLocation?.map((u) => u.user_id) || []),
      ];
      targetUsers = [...new Set([...targetUsers, ...matchedUserIds])].filter(
        (id) => id !== user?.id
      );

      // For premium users, include users with matching needs
      if (userData?.ispremium && itemType === "offer") {
        const { data: matchedNeeds, error: needsError } = await supabase
          .from("needs")
          .select("userid")
          .eq("category", offerCategory);
        if (needsError) {
          logError(needsError, { context: "Error fetching matched needs" });
        } else {
          const matchedNeedsUsers =
            matchedNeeds?.map((need) => need.userid) || [];
          targetUsers = [
            ...new Set([...targetUsers, ...matchedNeedsUsers]),
          ].filter((id) => id !== user?.id);
        }
      }

      if (targetUsers.length === 0) return; // No users to notify

      // Create notifications for all target users
      const notifications = targetUsers.map((userId: string) => ({
        userid: userId,
        type: "others",
        itemid: itemId,
        senderid: user?.id,
        message: `${
          itemType === "offer" ? "Offer" : "Need"
        } ${action}: ${itemTitle}`,
        isread: false,
        createdat: new Date().toISOString(),
        itemtype: itemType,
      }));

      const { error: notificationError } = await supabase
        .from("notifications")
        .insert(notifications);
      if (notificationError) throw notificationError;

      // Fetch online users for email notifications
      let onlineUsers: Set<string>;
      try {
        onlineUsers = await getOnlineUsers();
      } catch (error) {
        logError(error, {
          context: "Error fetching online users in createNotifications",
        });
        onlineUsers = new Set();
      }

      // Send emails to offline users
      const emailPromises = targetUsers
        .filter((userId) => !onlineUsers.has(userId))
        .map(async (userId) => {
          try {
            const { data: recipientData, error: recipientError } =
              await supabase
                .from("users")
                .select("email")
                .eq("id", userId)
                .single();
            if (recipientError) {
              logError(recipientError, {
                context: `Error fetching email for user ${userId}`,
              });
              return;
            }

            const emailText = `An offer you might be interested in, "${itemTitle}", has been ${action} by ${emailToName(
              user?.email || "Someone"
            )}. View it at ${process.env.NEXT_PUBLIC_APP_URL}/offer/${itemId}.`;
            const emailHtml = `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h1>Offer ${
                action.charAt(0).toUpperCase() + action.slice(1)
              } Notification</h1>
              <p>An offer you might be interested in, "<strong>${itemTitle}</strong>", has been ${action} by <strong>${emailToName(
              user?.email || "Someone"
            )}</strong>.</p>
              <p>
                <a href="${
                  process.env.NEXT_PUBLIC_APP_URL
                }/offer/${itemId}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                  View Offer
                </a>
              </p>
              <p>Best regards,<br>SkwerMkt Team</p>
            </div>
          `;

            const response = await fetch("/api/send-email", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                to: recipientData.email,
                subject: `Offer ${
                  action.charAt(0).toUpperCase() + action.slice(1)
                }: ${itemTitle}`,
                text: emailText,
                html: emailHtml,
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              logError(errorData, {
                context: `Email send failed for ${recipientData.email}`,
              });
            }
          } catch (error) {
            logError(error, {
              context: `Error in email process for user ${userId}`,
            });
          }
        });

      await Promise.all(emailPromises);
    } catch (error) {
      logError(error, { context: "Error creating notifications" });
      setToast({ message: "Error creating notifications.", type: "error" });
    }
  };

  // Modified saveEdit function
  const saveEdit = async () => {
    rateLimitThis(1, 5000, `updating this offer`);
    if (!isOnline) {
      setToast({
        message: "You are offline. Changes cannot be saved.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to edit offers.", type: "info" });
      router.push("/login?offer=" + id);
      return;
    }
    if (!editedOffer || !offer) {
      setToast({ message: "No changes to save.", type: "error" });
      return;
    }
    if (
      !editedOffer.title ||
      !editedOffer.description ||
      !editedOffer.category ||
      !editedOffer.price ||
      !editedOffer.location
    ) {
      setToast({
        message: "Please fill in all required fields.",
        type: "error",
      });
      return;
    }
    const maxMedia = user.ispremium ? 10 : 5;
    if (
      !editedOffer.media ||
      editedOffer.media.length < 3 ||
      editedOffer.media.length > maxMedia
    ) {
      setToast({
        message: `Please add between 3 and ${maxMedia} media items.`,
        type: "error",
      });
      return;
    }

    // Ensure tags are updated from tagsText
    const tagsArray = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");

    // Upload new media files and delete old ones if replaced
    setIsLoading(true);

    const categoryUpdated = await checkAndUpdateCategory(
      editedOffer.category,
      editedOffer?.is_service ?? false
    );
    if (!categoryUpdated) {
      logError("category not updated", { context: "handlesubmitOffers" });
    }

    const uploadedMedia = await Promise.all(
      (editedOffer.media || []).map(async (media, index) => {
        if (media.url.startsWith("blob:") && mediaFiles[index]?.file) {
          // Delete old media file if it exists
          if (mediaFiles[index].oldUrl) {
            try {
              const response = await fetch("/api/upload", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: mediaFiles[index].oldUrl }),
              });
              const data = await response.json();
              if (!response.ok) {
                logError(data.error || "Failed to delete media", {
                  context: "save edit",
                });
              }
            } catch (error) {
              logError(error || "Error removing old media", {
                context: "save edit",
              });
            }
          }

          // Upload new media file
          const formData = new FormData();
          formData.append("file", mediaFiles[index].file);
          try {
            const response = await fetch("/api/upload", {
              method: "POST",
              body: formData,
            });
            const data = await response.json();
            if (!response.ok) {
              throw new Error(data.error || "Failed to upload media");
            }
            return { type: media.type, url: data.url };
          } catch (error) {
            logError(error, { context: "Media upload error" });
            setToast({
              message: `Failed to upload media: ${(error as Error).message}`,
              type: "error",
            });
            throw error;
          }
        }
        return media;
      })
    );

    const hasPriceChanged =
      editedOffer.price !== offer.price ||
      editedOffer.priceunit !== offer.priceunit;

    const updatedOffer = {
      ...offer,
      ...editedOffer,
      media: uploadedMedia,
      tags: tagsArray,
      updatedat: new Date().toISOString(),
      old_price: hasPriceChanged
        ? `${displayPrice} ${offer.priceunit}`
        : offer.old_price,
    };
    setOffer(updatedOffer);
    setIsEditing(false);
    setMediaFiles({});
    setMediaPreviews({});

    try {
      setIsLoading(true);
      const { error } = await supabase
        .from("offers")
        .update(updatedOffer)
        .eq("id", offer.id);
      if (error) throw error;
      await createNotifications(
        offer.id,
        updatedOffer.title,
        "offer",
        "updated",
        updatedOffer.category || "",
        updatedOffer.tags || [],
        updatedOffer.location || ""
      );
      try {
        await getUserInteraction({
          recentPrice: updatedOffer.price,
          recentCategory: updatedOffer.category,
          recentLocation: updatedOffer.location,
          recentTags: updatedOffer.tags || [],
        });
      } catch (error) {
        setToast({ message: "A slight error occurred.", type: "error" });
        logError(error, { context: "Failed to update user interactions." });
      }
      localStorage.setItem(`offer_cache_${id}`, JSON.stringify(updatedOffer));
      setToast({ message: "Offer updated successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error updating offer:" });
      setOffer(offer);
      setEditedOffer({ ...offer });
      setToast({ message: "Error updating offer.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  // Update media item
  const updateMedia = (index: number, field: keyof Media, value: string) => {
    setEditedOffer((prev) => {
      if (!prev || !prev.media) return prev;
      const newMedia = [...prev.media];
      newMedia[index] = { ...newMedia[index], [field]: value };
      return { ...prev, media: newMedia };
    });
  };

  const removeMedia = async (index: number) => {
    if (editedOffer?.media && editedOffer.media.length <= 3) {
      setToast({
        message: "Minimum of 3 media items (images or videos) allowed.",
        type: "error",
      });
      return;
    }
    if (
      editedOffer?.media?.[index]?.url &&
      !editedOffer.media[index].url.startsWith("/card-")
    ) {
      try {
        const response = await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: editedOffer.media[index].url }),
        });
        const data = await response.json();
        if (!response.ok) {
          logError(data.error || "Failed to delete media", {
            context: "Error removing old media:",
          });
          // Continue even if deletion fails to avoid blocking the update
        }
      } catch (error) {
        logError(error, { context: "Error removing old media:" });
        // Continue even if deletion fails to avoid blocking the update
      }
    }
    setEditedOffer((prev) => {
      if (!prev || !prev.media) return prev;
      const newMedia = prev.media.filter((_, i) => i !== index);
      return { ...prev, media: newMedia };
    });
    setMediaPreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[index];
      return newPreviews;
    });
    setMediaFiles((prev) => {
      const newFiles = { ...prev };
      delete newFiles[index];
      return newFiles;
    });
  };

  const addMedia = () => {
    const maxMedia = user?.ispremium ? 10 : 5;
    if (editedOffer?.media && editedOffer.media.length >= maxMedia) {
      setToast({
        message: `Too many media for one offer. You still have more to create`,
        type: "error",
      });
      return;
    }
    setEditedOffer((prev) => {
      if (!prev) return prev;
      const newMedia = [
        ...(prev.media || []),
        { type: "image" as const, url: "/dummy.webp" },
      ];
      return { ...prev, media: newMedia };
    });
  };

  // Modified handleFileUpload function
  const handleFileUpload = async (index: number, file: File) => {
    const isPremiumWithMoreMedia = user?.ispremium;

    const validTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
      "video/ogg",
    ];
    if (!validTypes.includes(file.type)) {
      setToast({
        message:
          "Only images (JPEG, PNG, WebP) or videos (MP4, WebM, OGG) are allowed.",
        type: "error",
      });
      return;
    }

    if (file.type.startsWith("video") && !isPremiumWithMoreMedia) {
      setToast({
        message:
          "Currently you can upload ONLY images. Try VIP to upload videos",
        type: "error",
      });
      return;
    }

    let processedFile = file;
    let isTrimmed = false;

    if (file.type.startsWith("video")) {
      setIsProcessingVideo({ index, value: true });
      try {
        const video = document.createElement("video");
        video.src = URL.createObjectURL(file);
        await new Promise((resolve) => {
          video.onloadedmetadata = () => resolve(null);
        });
        const duration = video.duration;
        URL.revokeObjectURL(video.src);
        // Process video (convert to WebM and trim if needed)
        processedFile = await processVideo(file);
        if (duration > 15) {
          isTrimmed = true;
        }
      } catch (error) {
        setToast({
          message:
            error instanceof Error
              ? `Error processing video: ${error.message}`
              : "Error processing video.",
          type: "error",
        });
        setIsProcessingVideo({ index, value: false });
        return;
      } finally {
        setIsProcessingVideo({ index, value: false });
      }
    }

    const objectUrl = URL.createObjectURL(processedFile);
    setMediaPreviews((prev) => ({ ...prev, [index]: objectUrl }));
    setMediaFiles((prev) => ({
      ...prev,
      [index]: {
        file: processedFile,
        oldUrl:
          editedOffer?.media?.[index]?.url &&
          !editedOffer.media[index].url.startsWith("/card-")
            ? editedOffer.media[index].url
            : null,
      },
    }));
    updateMedia(
      index,
      "type",
      file.type.startsWith("video") ? "video" : "image"
    );
    updateMedia(index, "url", objectUrl);

    if (isTrimmed) {
      setToast({ message: "Video trimmed to 15 seconds.", type: "success" });
    }
  };

  if (!offer) {
    return <ReturnableComponent />;
  }

  const isVendor = currentUserId === offer.vendorid;

  const ChatActions = () => {
    // buyer = current user (interested), seller = offer vendor
    const buyerId = currentUserId;
    const sellerId = offer.vendorid;

    // Guard – all required values exist
    if (
      !offer.id ||
      !buyerId ||
      !sellerId ||
      typeof offer.price !== "number" ||
      !offer.priceunit
    ) {
      return null;
    }

    return (
      <div className="flex items-center justify-between gap-5">
        <ContractProgress
          itemId={offer.id}
          buyerId={buyerId}
          sellerId={sellerId}
        />
        <SignedContractBtn
          itemId={offer.id}
          itemType="offer"
          itemTitle={offer.title}
          price={offer.price}
          currency={offer.priceunit}
          otherUserId={sellerId}
          setToast={setToast}
          onStepUpdate={() => mutateMessages?.()}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--white)] font-roboto">
      <ToastNote toast={toast} setToast={setToast} />
      {/* Sticky Header */}
      <div className="flex items-center justify-center max-w-7xl mx-auto px-5 py-2 max-sm:px-0">
        <div className="flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]">
          <span className="flex items-center text-[var(--black)] font-semibold">
            {" "}
            Skwer
            <Image width={30} height={30} src={"/logo.svg"} alt="logo" />
          </span>{" "}
          <span className="flex items-center gap-2 md:gap-5">
            <p className="text-sm font-light flex items-center gap-1 text-[var(--dark)]">
              {user?.email && (
                <FaRegUserCircle className="text-lg text-[var(--primary)]" />
              )}{" "}
              {truncateText(emailToName(user?.email ?? ""), 8)}
            </p>
            <LogoutBtn setToast={setToast} redirect={`offer=${offer.id}`} />
          </span>
        </div>
      </div>
      <div className="flex max-sm:justify-center max-w-7xl mx-auto">{user && <BalanceDisplay setToast={setToast} />}</div>
      <div className="max-w-7xl mx-auto px-5 pt-10 pb-5  sticky top-0 z-10 bg-[var(--white)] text-lg flex items-center justify-between flex-wrap gap-2">
        <div
          onClick={() => router.back()}
          className="flex items-center gap-2 cursor-pointer"
        >
          <IoReturnUpBack /> <span className="text-xs">Back</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center text-[var(--dark)] gap-1 text-sm">
            <IoPricetagOutline className="text-xl" />
            {vendorTitle ? (
              <Link
                href={`/${vendorTitle}`}
                className="hover:underline"
                aria-label="See brand"
              >
                {vendorTitle}
              </Link>
            ) : (
              <span>Loading...</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-5 pb-10">
        <>
          {!isEditing ? (
            <div className="flex flex-wrap gap-1 max-sm:gap-[2px]">
              {offer.media?.map((media: Media, index: number) => (
                <a
                  href={media.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  key={index}
                  className="flex-1 basis-[calc(25%-0.25rem)] lg:basis-[calc(12.5%-0.25rem)]"
                >
                  {media.type === "video" ? (
                    <video
                      width="500"
                      height="500"
                      controls
                      muted
                      className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                    >
                      <source src={media.url} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  ) : (
                    <Image
                      priority
                      src={media.url || "/dummy.webp"}
                      alt={`Media ${index}`}
                      width={500}
                      height={500}
                      className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                    />
                  )}
                </a>
              )) || <p>No media available.</p>}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1 max-sm:gap-[2px]">
                {editedOffer?.media?.map((media, index) => (
                  <div
                    key={index}
                    className="flex-1 basis-[calc(25%-0.25rem)] lg:basis-[calc(12.5%-0.25rem)]"
                  >
                    <input
                      type="file"
                      id={"upload" + index}
                      accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/ogg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(index, file);
                      }}
                      className="hidden"
                    />
                    <label
                      htmlFor={"upload" + index}
                      className="cursor-pointer"
                    >
                      {mediaPreviews[index] ? (
                        media.type === "video" ? (
                          <>
                            {isProcessingVideo &&
                            isProcessingVideo.index === index &&
                            isProcessingVideo.value === true ? (
                              <div className="w-full h-[150px] lg:h-[250px] relative flex justify-center items-center">
                                <Image
                                  src={"/loader.svg"}
                                  alt={"a moment.."}
                                  width={100}
                                  height={100}
                                  className="absolute z-2"
                                />
                                <Image
                                  src={"/blur.webp"}
                                  alt={`blur`}
                                  width={500}
                                  height={500}
                                  className="rounded-lg w-full object-cover h-full blur-xl"
                                  priority
                                />
                              </div>
                            ) : (
                              <video
                                width="500"
                                height="500"
                                autoPlay
                                className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                                muted
                                style={{ pointerEvents: "none" }}
                              >
                                <source
                                  src={mediaPreviews[index]}
                                  type="video/mp4"
                                />
                                Your browser does not support the video tag.
                              </video>
                            )}
                          </>
                        ) : (
                          <Image
                            priority
                            src={mediaPreviews[index] || "/dummy.webp"}
                            alt={`Preview ${index}`}
                            width={500}
                            height={500}
                            className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                          />
                        )
                      ) : media.url && media.url !== "/dummy.webp" ? (
                        media.type === "video" ? (
                          <>
                            {isProcessingVideo &&
                            isProcessingVideo.index === index &&
                            isProcessingVideo.value === true ? (
                              <div className="w-full h-[150px] lg:h-[250px] relative flex justify-center items-center">
                                <Image
                                  src={"/loader.svg"}
                                  alt={"a moment.."}
                                  width={100}
                                  height={100}
                                  className="absolute z-2"
                                />
                                <Image
                                  src={"/blur.webp"}
                                  alt={`blur`}
                                  width={500}
                                  height={500}
                                  className="rounded-lg w-full object-cover h-full blur-xl"
                                  priority
                                />
                              </div>
                            ) : (
                              <video
                                width="500"
                                height="500"
                                autoPlay
                                muted
                                className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                                style={{ pointerEvents: "none" }}
                              >
                                <source src={media.url} type="video/mp4" />
                                Your browser does not support the video tag.
                              </video>
                            )}
                          </>
                        ) : (
                          <Image
                            priority
                            src={media.url || "/dummy.webp"}
                            alt={`Media ${index}`}
                            width={500}
                            height={500}
                            className="w-full rounded object-cover h-[150px] lg:h-[250px]"
                          />
                        )
                      ) : (
                        <>
                          {isProcessingVideo &&
                          isProcessingVideo.index === index &&
                          isProcessingVideo.value === true ? (
                            <div className="w-full h-[150px] lg:h-[250px] relative flex justify-center items-center">
                              <Image
                                src={"/loader.svg"}
                                alt={"a moment.."}
                                width={100}
                                height={100}
                                className="absolute z-2"
                              />
                              <Image
                                src={"/blur.webp"}
                                alt={`blur`}
                                width={500}
                                height={500}
                                className="rounded-lg w-full object-cover h-full blur-xl"
                                priority
                              />
                            </div>
                          ) : (
                            <div className="w-full object-cover h-[150px] lg:h-[250px] flex items-center justify-center bg-gray-200 rounded">
                              Upload
                            </div>
                          )}
                        </>
                      )}
                    </label>
                    <button
                      onClick={() => removeMedia(index)}
                      className="cursor-pointer w-10 h-10 flex justify-center items-center animate-pulse"
                      aria-label="Remove media"
                    >
                      <IoIosRemoveCircleOutline className="text-3xl" />
                    </button>
                  </div>
                )) || <p>No media.</p>}
              </div>
              <button
                onClick={addMedia}
                className="border border-[var(--primary)] text-[var(--primary)] p-2.5 rounded mt-2.5 cursor-pointer hover:opacity-[.75] transition-all flex items-center gap-2"
                aria-label="Add media"
              >
                <FaPlus /> Media
              </button>
            </>
          )}
        </>
        {/* Offer Info Card */}
        <div
          className="flex max-md:flex-col gap-5 pt-5"
          style={{ maxWidth: isEditing ? "40rem" : "100%" }}
        >
          <section className="rounded-lg border border-[var(--light)] w-full h-fit p-6 max-sm:px-5 bg-[var(--white)]">
            {isEditing && (
              <div className="my-5">
                <PremiumOfferBtn
                  offer={editedOffer}
                  brandStyles={{
                    accent: "var(--accent)",
                    buttonStyle: "12",
                  }}
                  setToast={setToast}
                />
              </div>
            )}
              <div className="my-5">
            {!isVendor && <SupportButton offer={offer} setToast={setToast} />}
                <GroupBuyBtn
                  offerId={offer.id}
                  offerTitle={offer.title}
                  offerPrice={offer?.price ?? 0}
                  offerCurrency="NGN"
                  vendorId={offer.vendorid}
                  setToast={setToast}
                />
              </div>
            <h1 className="text-2xl max-sm:text-center font-bold font-poppins mb-4 text-[var(--primary)]">
              {isEditing ? (
                <input
                  value={editedOffer?.title ?? ""}
                  onChange={(e) =>
                    setEditedOffer((prev) =>
                      prev ? { ...prev, title: e.target.value } : prev
                    )
                  }
                  className="w-full p-2 border-b-2 border-[var(--light)] focus:outline-none focus:border-[var(--light)]"
                  aria-label="Edit offer title"
                />
              ) : (
                offer.title
              )}
            </h1>
            <div className="flex items-center max-sm:justify-center gap-2 text-sm text-[var(--primary)] mb-4">
              <GoDotFill />
              {isEditing ? (
                <div className="flex gap-2 items-center relative">
                  <Dropdown
                    label="Category"
                    onSelect={handleCategorySelect} // MODIFIED: Use new handler
                    isSearchable
                    placeholder="Search or select category..."
                  />
                  <input
                    type="text"
                    value={editedOffer?.category ?? ""}
                    className="flex-[1] h-full outline-none"
                    onChange={handleCategoryInputChange} // ADDED: Handle custom input
                    onFocus={() => setShowTypePopup(!!editedOffer?.category)} // ADDED: Show popup if category exists
                    placeholder="Enter or select a category"
                    ref={inputRef}
                  />
                  {showTypePopup && (
                    <div className="absolute z-20 bottom-full bg-[var(--white)] border border-[var(--light)] text-[var(--dark)] rounded-xl shadow-xl p-2">
                      <p className="text-xs mb-2 text-[var(--black)]">
                        This is a?
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleTypeSelect(true)}
                          className={`text-xs underline ${
                            editedOffer?.is_service === true
                              ? "text-[var(--accent)] font-bold"
                              : ""
                          }`}
                        >
                          Service
                        </button>
                        <button
                          onClick={() => handleTypeSelect(false)}
                          className={`text-xs underline ${
                            editedOffer?.is_service === false
                              ? "text-[var(--accent)] font-bold"
                              : ""
                          }`}
                        >
                          Product
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                offer.category
              )}
            </div>
            <div className="max-sm:text-center">
              {isEditing ? (
                <textarea
                  value={editedOffer?.description ?? ""}
                  onChange={(e) =>
                    setEditedOffer((prev) =>
                      prev ? { ...prev, description: e.target.value } : prev
                    )
                  }
                  className="w-full p-3 border border-[var(--light)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--light)]"
                  rows={4}
                  aria-label="Edit offer description"
                />
              ) : (
                <p className="text-[var(--dark)]">{offer.description}</p>
              )}
            </div>
            <div className="mt-10">
              <div className="text-sm">
                <span className="font-medium text-[var(--primary)]">
                  Price:{" "}
                </span>
                {isEditing ? (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={editedOffer?.price ?? 0}
                        onChange={(e) =>
                          setEditedOffer((prev) =>
                            prev
                              ? { ...prev, price: Number(e.target.value) }
                              : prev
                          )
                        }
                        className="p-2 border-b-2 border-[var(--light)] w-1/2 focus:outline-none focus:border-[var(--light)]"
                        aria-label="Edit price"
                      />
                      <input
                        value={editedOffer?.priceunit ?? ""}
                        onChange={(e) =>
                          setEditedOffer((prev) =>
                            prev ? { ...prev, priceunit: e.target.value } : prev
                          )
                        }
                        className="p-2 border-b-2 border-[var(--light)] w-1/2 focus:outline-none focus:border-[var(--light)]"
                        aria-label="Edit price unit"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {offer.old_price &&
                    offer.old_price === `${displayPrice} ${offer.priceunit}` ? (
                      <></>
                    ) : offer.old_price ? (
                      <span className="text-[var(--dark)] text-xs flex items-center gap-2">
                        Was <i className="line-through">{offer.old_price}</i>
                      </span>
                    ) : null}
                    Now {displayPrice} {offer.priceunit}
                  </>
                )}
              </div>
              <div className="text-sm mt-2">
                <span className="font-medium text-[var(--primary)]">
                  Location:{" "}
                </span>
                {isEditing ? (
                  <input
                    value={editedOffer?.location ?? ""}
                    onChange={(e) =>
                      setEditedOffer((prev) =>
                        prev ? { ...prev, location: e.target.value } : prev
                      )
                    }
                    className="p-2 border-b-2 border-[var(--light)] w-full focus:outline-none focus:border-[var(--light)]"
                    aria-label="Edit location"
                  />
                ) : (
                  `@${offer.location}`
                )}
              </div>
              <div className="text-xs mt-5">
                {isEditing ? (
                  <span className="flex items-center gap-2">
                    <span className="text-[var(--primary)]">Tags:</span>
                    <input
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                      placeholder="tags (comma-separated)"
                      className="p-2 border-b-2 border-[var(--light)] w-full focus:outline-none focus:border-[var(--light)]"
                      aria-label="Edit tags"
                    />
                  </span>
                ) : (
                  <p className="inline-block px-3 py-1 bg-[var(--light)] text-[var(--dark)] rounded-xl">
                    Tag: {offer.tags?.join(", ") || "No tags"}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center flex-wrap gap-5">
              {!isEditing && (
                <div className="mt-6">
                  <h2 className={`flex items-center gap-1 text-sm`}>
                    {offer.approvals?.includes(currentUserId) ? (
                      <PiSealCheckFill
                        onClick={handleApproval}
                        className="text-3xl cursor-pointer text-[var(--accent)]"
                        aria-label="Toggle approval"
                      />
                    ) : (
                      <PiSealCheckBold
                        onClick={handleApproval}
                        className="text-3xl text-[var(--accent)] cursor-pointer animate-pulse"
                      />
                    )}

                    <span
                      className="text-[var(--dark)]"
                      style={{
                        color: offer.approvals?.includes(currentUserId)
                          ? "var(--accent)"
                          : "var(--dark)",
                        fontWeight: offer.approvals?.includes(currentUserId)
                          ? "600"
                          : "400",
                      }}
                    >
                      {formatNumber(offer?.approvals?.length ?? 0)}
                    </span>
                  </h2>
                </div>
              )}
              {!isEditing && (
                <div className="mt-6">
                  <h2 className={`flex items-center gap-1 text-sm`}>
                    {offer.disapprovals?.includes(currentUserId) ? (
                      <BsHandThumbsDownFill
                        onClick={handleDisapproval}
                        className="text-3xl cursor-pointer text-[tomato]"
                        aria-label="Toggle approval"
                      />
                    ) : (
                      <BsHandThumbsDown
                        onClick={handleDisapproval}
                        className="text-3xl text-[tomato] cursor-pointer animate-pulse"
                      />
                    )}

                    <span
                      style={{
                        color: offer.disapprovals?.includes(currentUserId)
                          ? "tomato"
                          : "var(--dark)",
                        fontWeight: offer.disapprovals?.includes(currentUserId)
                          ? "600"
                          : "400",
                      }}
                    >
                      {formatNumber(offer?.disapprovals?.length ?? 0)}
                    </span>
                  </h2>
                </div>
              )}
              <audio
                ref={audioApproveRef}
                src="/sounds/approve.mp3"
                preload="auto"
              />
              <audio
                ref={audioDisapproveRef}
                src="/sounds/disapprove.mp3"
                preload="auto"
              />
            </div>
            {/* Edit Buttons for Vendor */}
            {isVendor && (
              <div className="flex gap-4 mt-6">
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="bg-[var(--primary)] text-[var(--white)] px-6 py-2 rounded-full cursor-pointer hover:opacity-[.75] transition-all"
                    aria-label="Edit offer"
                  >
                    Edit Offer
                  </button>
                ) : (
                  <>
                    <button
                      onClick={saveEdit}
                      className="bg-[var(--primary)] flex items-center gap-2 cursor-pointer text-[var(--white)] px-6 py-2 rounded-full hover:opacity-[.75] transition-all"
                      aria-label="Save update"
                    >
                      Save{" "}
                      {isLoading && (
                        <Image
                          src={"/loader.svg"}
                          width={30}
                          height={30}
                          alt="loading.."
                        />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditedOffer({ ...offer });
                        setMediaFiles({});
                        setMediaPreviews({});
                        setTagsText(offer?.tags?.join(", ") || "");
                      }}
                      className="bg-[var(--light)] cursor-pointer text-[var(--black)] px-6 py-2 rounded-full hover:opacity-[.75] transition-all"
                      aria-label="Cancel edit"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Comments Section */}
          {!isEditing && (
            <section className="bg-[var(--white)] rounded-lg max-sm:w-full h-fit w-lg pb-6">
              <h2 className="text-lg font-semibold pt-6 pb-2 font-poppins text-[var(--primary)]">
                Comments ({offer.commentlength || 0})
              </h2>
              <ul className="list-none py-5 max-h-[400px] overflow-y-auto">
                {commentsList.map((comment) => (
                  <li
                    key={comment.id}
                    onClick={() =>
                      setClickedCommentId((prev) =>
                        prev === comment.id ? null : comment.id
                      )
                    }
                    className="bg-[var(--light)] p-2 px-5 mb-2.5 rounded-3xl w-fit animate-fade-in shadow-sm"
                  >
                    <div className="text-[10px] text-[var(--dark)]">
                      <strong>
                        <a
                          href={`mailto:${userEmails[comment.userid] || ""}`}
                          className="hover:underline"
                          aria-label={`Email ${emailToName(
                            userEmails[comment.userid] || "Loading.."
                          )}`}
                        >
                          {emailToName(
                            userEmails[comment.userid] || "Loading.."
                          )}
                        </a>
                      </strong>{" "}
                      ({moment(comment.createdat).fromNow()})
                    </div>
                    <p className="text-sm">{comment.comment}</p>
                    {comment.userid === currentUserId &&
                      clickedCommentId === comment.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteComment(comment.id);
                            setClickedCommentId(null); // optional: close after delete
                          }}
                          className="bg-[var(--light)] text-[var(--white)] shadow px-2 py-1 text-xs rounded mt-1.25 cursor-pointer hover:bg-[var(--accent)] transition-colors"
                          aria-label="Delete comment"
                        >
                          Delete
                        </button>
                      )}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="w-full p-3 py-2 border border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  aria-label="Add a comment"
                />
                <button
                  onClick={addComment}
                  disabled={!newComment.trim()}
                  className="bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-full disabled:cursor-not-allowed transition-all"
                  aria-label="Submit comment"
                >
                  Comment
                </button>
              </div>
            </section>
          )}

          {/* Chat Section */}
          {!isVendor && user && (
            <section className="bg-[var(--white)] rounded-lg border max-sm:w-full h-fit w-lg  border-[var(--light)] p-6">
              <h2 className="text-lg border-b border-[var(--light)] font-semibold pb-2 font-poppins text-[var(--primary)]">
                Messages
              </h2>
              <div
                ref={chatContainerRef}
                className="max-h-[400px] overflow-y-auto p-4 px-0 rounded-lg"
              >
                {messagesList.length > 0 ? (
                  messagesList.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.senderid === currentUserId
                          ? "justify-end"
                          : "justify-start"
                      } mb-4 animate-fade-in`}
                      onClick={() =>
                        setClickedMessageId((prev) =>
                          prev === message.id ? null : message.id
                        )
                      }
                    >
                      <div
                        className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${
                          message.senderid === currentUserId
                            ? "bg-[var(--primary)] text-[var(--white)]"
                            : "bg-[var(--light)] text-[var(--black)]"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <div className="flex justify-between text-[10px] gap-1 items-center mt-1">
                          <p className="opacity-[.8]">
                            {moment(message.createdat).fromNow()}
                          </p>
                          {message.senderid === currentUserId &&
                            clickedMessageId === message.id && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteMessage(message.id);
                                  setClickedMessageId(null); // optional: close after delete
                                }}
                                className="bg-[var(--light)] hover:bg-[var(--accent)] px-2 py-1 rounded-full transition-all"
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
                    <p>No messages yet. Start a conversation!</p>
                    <div className="mt-4">
                      <p className="text-sm mb-2">Quick starters:</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {suggestions.map((suggestion, index) => (
                          <button
                            key={index}
                            onClick={() => addMessage(suggestion)}
                            className="bg-[var(--light)] text-[var(--black)] px-2 py-1 rounded-full transition-all text-[10px]"
                            aria-label={`Send suggestion: ${suggestion}`}
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {/* Sticky Message Input */}
              <div className="sticky bottom-5 pt-4 flex flex-col gap-2">
                <ChatActions />
                <div className="flex items-center gap-2 text-sm">
                  <input
                    type="text"
                    value={newMessageContent}
                    onChange={(e) => setNewMessageContent(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 p-2 border w-full border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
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
            </section>
          )}
        </div>
      </main>
      {user && <NotificationIcon userId={user?.id ?? null} />}
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this message?"
        onCancel={() => {
          setIsConfirm(false);
          setMessageToDelete(null);
          setCommentToDelete(null);
        }}
        loading={isLoadingDelete}
        onContinue={() => {
          if (commentToDelete) {
            deleteComment(commentToDelete);
          } else if (messageToDelete) {
            deleteMessage(messageToDelete);
          }
        }}
      />
    </div>
  );
}
