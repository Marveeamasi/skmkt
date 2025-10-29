"use client";
import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Need,
  Message,
  Category,
  Notification,
  Toast,
  NetworkInformation,
  NavigatorNetwork,
} from "@/types/index";
import { GoDotFill } from "react-icons/go";
import { IoReturnUpBack } from "react-icons/io5";
import { BiMessageSquareEdit } from "react-icons/bi";
import moment from "moment";
import { supabase } from "@/lib/supabase";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useUser } from "@/context/UserContext";
import ToastNote from "@/components/ToastNote";
import { FaRegUserCircle } from "react-icons/fa";
import { emailToName, truncateText } from "@/utils/charFormatter";
import LogoutBtn from "@/components/LogoutBtn";
import Image from "next/image";
import Confirm from "@/components/Confirm";
import { NotificationIcon } from "@/components/NotificationIcon";
import ReturnableComponent from "@/components/ReturnableComponent";
import Dropdown from "@/components/DropDown";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { logError } from "@/utils/logError";
import { checkAndUpdateCategory } from "@/utils/catCheck";
import { getOnlineUsers } from "@/utils/getOnlineUsers";
import { convertPrice } from "@/utils/currencyConverter";
import ContractProgress from "@/components/ContractProgress";
import SignedContractBtn from "@/components/SignedContract";

export default function NeedsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, getUserInteraction } = useUser();
  const currentUserId = user?.id || "";
  const [need, setNeed] = useState<Need | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [messagesList, setMessagesList] = useState<Message[]>([]);
  const [newMessageContent, setNewMessageContent] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editedNeed, setEditedNeed] = useState<Partial<Need> | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [tagsText, setTagsText] = useState(editedNeed?.tags?.join(", ") || "");
  const [isLoading, setIsLoading] = useState(false);
  const [clickedMessageId, setClickedMessageId] = useState<string | null>(null);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const [isLoadingDelete, setIsLoadingDelete] = useState<boolean>(false);
  const prevNetworkStatus = useRef<"online" | "offline">(
    navigator.onLine ? "online" : "offline"
  );
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [showTypePopup, setShowTypePopup] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [displayPrice, setDisplayPrice] = useState<string>("");

  useEffect(() => {
    const updatePrices = async () => {
      const price = await convertPrice(need?.price ?? 0, user?.country);
      setDisplayPrice(price);
    };
    if (need) {
      updatePrices();
    }
  }, [need?.price, need, user?.country]);

  useEffect(() => {
    if (category !== null || tagsText !== editedNeed?.tags?.join(", ")) {
      setEditedNeed((prev) => ({
        ...prev,
        ...(category !== null && {
          category,
          is_service:
            category === editedNeed?.category ? editedNeed?.is_service : null,
        }),
        tags: tagsText
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag !== "") || ["default"],
      }));
    }
  }, [
    category,
    tagsText,
    editedNeed?.category,
    editedNeed?.is_service,
    editedNeed?.tags,
  ]);

  // MODIFIED: Update category handling to include is_service
  const handleCategorySelect = (category: string, is_service?: boolean) => {
    setCategory(category as Category);
    setEditedNeed((prev) => ({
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
    setEditedNeed((prev) => ({ ...prev, category: value, is_service: null }));
    setShowTypePopup(!!value); // Show popup when typing
  };

  // ADDED: Handle service/product selection
  const handleTypeSelect = (is_service: boolean) => {
    setEditedNeed((prev) => ({ ...prev, is_service }));
    setShowTypePopup(false);
  };

  // Fetch need from Supabase
  const { data: needData, error: needError } = useSupabaseQuery<Need>(
    `need:${id}`,
    async () => {
      const { data, error } = await supabase
        .from("needs")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      localStorage.setItem(`need_cache_${id}`, JSON.stringify(data));
      return data;
    },
    {
      enabled: !!id && isOnline,
      subscription: { table: "needs", event: "UPDATE", filter: `id=eq.${id}` },
    }
  );

  // Fetch messages from Supabase
  const {
    data: messagesData,
    error: messagesError,
    mutate: mutateMessages,
  } = useSupabaseQuery<Message[]>(
    `messages:need:${id}`,
    async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("type", "need")
        .eq("itemid", id)
        .in("senderid", [currentUserId, need?.customerid].filter(Boolean))
        .in("receiverid", [currentUserId, need?.customerid].filter(Boolean))
        .order("createdat", { ascending: true });
      if (error) throw error;
      localStorage.setItem(`messages_cache_${id}`, JSON.stringify(data || []));
      return data || [];
    },
    {
      enabled: !!need && isOnline,
      subscription: {
        table: "messages",
        event: "*",
        filter: `type=eq.need,itemid=eq.${id},senderid=in.(${currentUserId},${need?.customerid}),receiverid=in.(${currentUserId},${need?.customerid})`,
      },
    }
  );

  // Fetch customer email
  useEffect(() => {
    if (need?.customerid) {
      const fetchCustomerEmail = async () => {
        try {
          const { data, error } = await supabase
            .from("users")
            .select("email")
            .eq("id", need.customerid)
            .single();
          if (error) throw error;
          setCustomerEmail(data.email);
        } catch (error) {
          logError(error, { context: "Error fetching customer email" });
          setToast({
            message: "Error fetching customer email.",
            type: "error",
          });
        }
      };
      fetchCustomerEmail();
    }
  }, [need?.customerid]);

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
    if (needError && isOnline) {
      try {
        const cachedNeed = localStorage.getItem(`need_cache_${id}`);
        if (cachedNeed) {
          setNeed(JSON.parse(cachedNeed));
          setEditedNeed(JSON.parse(cachedNeed));
          setToast({ message: "Using cached need data.", type: "info" });
        } else {
          setToast({
            message: "Error loading need and no cached data available.",
            type: "error",
          });
        }
      } catch (e) {
        logError(e, { context: "Failed to parse cached need" });
        setToast({ message: "Error loading cached data.", type: "error" });
      }
    }
  }, [needError, isOnline, id]);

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
    if (needData) {
      setNeed(needData);
      setEditedNeed({ ...needData });
    }
    if (needError && isOnline) {
      setToast({ message: "Error fetching need.", type: "error" });
    }
  }, [needData, needError, isOnline]);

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

  // Message suggestions
  const suggestions = need
    ? [
        `Hi, I'm interested in helping with your "${need.title}". Can we discuss the details?`,
        `Hello! I have experience in ${need.category}. What's your timeline for this need in ${need.location}?`,
        `Greetings, I'd like to offer my services for "${need.title}" at around ${displayPrice} ${need.priceunit}. Let's chat!`,
      ]
    : [];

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
      router.push("/login?need=" + id);
      return;
    }
    const contentToSend = customContent || newMessageContent;
    if (!contentToSend.trim() || !need) {
      setToast({ message: "Message cannot be empty.", type: "error" });
      return;
    }

    const newMessage: Omit<Message, "id"> = {
      senderid: currentUserId,
      receiverid:
        need.customerid === currentUserId ? "vendor1" : need.customerid,
      type: "need",
      itemid: need.id,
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
        itemid: need.id,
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
          logError(recipientError, {
            context: "fetch recipient email in addMessage",
            recipientId: newMessage.receiverid,
          });
          throw recipientError;
        }

        const emailText = `You have a new message from ${emailToName(
          user?.email || "Someone"
        )} regarding the need "${need.title}": "${contentToSend}". View it at ${
          process.env.NEXT_PUBLIC_APP_URL
        }/notifications.`;
        const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1>New Message Notification</h1>
          <p>You have a new message from <strong>${emailToName(
            user?.email || "Someone"
          )}</strong> regarding the need "<strong>${need.title}</strong>":</p>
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
              subject: `New Message Regarding Need: ${need.title}`,
              text: emailText,
              html: emailHtml,
            }),
          });
        } catch (emailError) {
          logError(emailError, {
            context: "Failed to send email in addMessage",
          });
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
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setToast({ message: "Message deleted successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error deleting message" });
      mutateMessages();
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setToast({ message: "Error deleting message.", type: "error" });
    } finally {
      setIsLoadingDelete(false);
      setIsConfirm(false);
    }
  };

  const createNotifications = async (
    itemId: string,
    itemTitle: string,
    itemType: "offer" | "need",
    action: "created" | "updated",
    needCategory: string,
    needTags: string[],
    needLocation: string
  ) => {
    try {
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("loyalists, ispremium")
        .eq("id", user?.id)
        .single();
      if (userError) throw userError;

      const loyalists = userData?.loyalists || [];
      let targetUsers: string[] = [...loyalists];

      const { data: matchedUsersByCategory, error: categoryError } =
        await supabase
          .from("user_insights")
          .select("user_id")
          .eq("recent_category", needCategory)
          .neq("user_id", user?.id);
      if (categoryError) {
        logError(categoryError, {
          context: "Error fetching users by category",
        });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      const { data: matchedUsersByTags, error: tagsError } = await supabase
        .from("user_insights")
        .select("user_id")
        .contains("recent_tags", needTags)
        .neq("user_id", user?.id);
      if (tagsError) {
        logError(tagsError, { context: "Error fetching users by tags" });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      const { data: matchedUsersByLocation, error: locationError } =
        await supabase
          .from("user_insights")
          .select("user_id")
          .ilike("recent_location", `%${needLocation.toLowerCase()}%`)
          .neq("user_id", user?.id);
      if (locationError) {
        logError(locationError, {
          context: "Error fetching users by location",
        });
        setToast({ message: "Error fetching matched users.", type: "error" });
      }

      const matchedUserIds = [
        ...(matchedUsersByCategory?.map((u) => u.user_id) || []),
        ...(matchedUsersByTags?.map((u) => u.user_id) || []),
        ...(matchedUsersByLocation?.map((u) => u.user_id) || []),
      ];
      targetUsers = [...new Set([...targetUsers, ...matchedUserIds])].filter(
        (id) => id !== user?.id
      );

      if (userData?.ispremium && itemType === "need") {
        const { data: matchedOffers, error: offersError } = await supabase
          .from("offers")
          .select("vendorid")
          .eq("category", needCategory)
          .eq("is_premium", true)
          .contains("premium_features", ["alert on relevant needs"]);
        if (offersError) {
          logError(offersError, { context: "Error fetching matched offers" });
        } else {
          const matchedOfferVendors =
            matchedOffers?.map((offer) => offer.vendorid) || [];
          targetUsers = [
            ...new Set([...targetUsers, ...matchedOfferVendors]),
          ].filter((id) => id !== user?.id);
        }
      }

      if (targetUsers.length === 0) return;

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

      let onlineUsers: Set<string>;
      try {
        onlineUsers = await getOnlineUsers();
      } catch (error) {
        logError(error, {
          context: "Error fetching online users in createNotifications",
        });
        onlineUsers = new Set();
      }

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

            const emailText = `A need you might be interested in, "${itemTitle}", has been ${action} by ${emailToName(
              user?.email || "Someone"
            )}. View it at ${process.env.NEXT_PUBLIC_APP_URL}/need/${itemId}.`;
            const emailHtml = `
              <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h1>Need ${
                  action.charAt(0).toUpperCase() + action.slice(1)
                } Notification</h1>
                <p>A need you might be interested in, "<strong>${itemTitle}</strong>", has been ${action} by <strong>${emailToName(
              user?.email || "Someone"
            )}</strong>.</p>
                <p>
                  <a href="${
                    process.env.NEXT_PUBLIC_APP_URL
                  }/need/${itemId}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                    View Need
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
                subject: `Need ${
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

  // Save edited need (MODIFIED: Now also calls createNotificationsForPremiumOffers after loyalist notifications for 'updated' action)
  const saveEdit = async () => {
    rateLimitThis(1, 5000, `updating this need`);
    if (!isOnline) {
      setToast({
        message: "You are offline. Changes cannot be saved.",
        type: "error",
      });
      return;
    }
    if (!user) {
      setToast({ message: "Please log in to edit needs.", type: "info" });
      router.push("/login?need=" + id);
      return;
    }
    if (!editedNeed || !need) {
      setToast({ message: "No changes to save.", type: "error" });
      return;
    }
    if (
      !editedNeed.title ||
      !editedNeed.description ||
      !editedNeed.category ||
      !editedNeed.price ||
      !editedNeed.location ||
      editedNeed.is_service === null
    ) {
      setToast({
        message: `Please fill in all required fields, ${
          editedNeed.is_service &&
          `including whether the category is a service or product.`
        }`,
        type: "error",
      });
      return;
    }

    // Ensure tags are updated from tagsText before saving
    const tagsArray = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");
    const updatedNeed = {
      ...need,
      ...editedNeed,
      tags: tagsArray, // Explicitly set tags from tagsText
      updatedat: new Date().toISOString(),
    };

    setIsLoading(true);

    const categoryUpdated = await checkAndUpdateCategory(
      editedNeed.category,
      editedNeed?.is_service ?? false
    );
    if (!categoryUpdated) {
      logError("category not updated", { context: "handlesubmitneeds" });
    }

    setNeed(updatedNeed);

    try {
      const { error } = await supabase
        .from("needs")
        .update(updatedNeed)
        .eq("id", need.id);
      if (error) throw error;

      if (navigator.onLine) {
        await createNotifications(
          need.id,
          updatedNeed.title,
          "need",
          "updated",
          updatedNeed.category || "",
          updatedNeed.tags || [],
          updatedNeed.location || ""
        );
      } else {
        setToast({
          message: "You are offline. Notifications will not be sent.",
          type: "info",
        });
      }

      try {
        await getUserInteraction({
          recentPrice: updatedNeed.price,
          recentCategory: updatedNeed.category,
          recentLocation: updatedNeed.location,
          recentTags: updatedNeed.tags || [],
        });
      } catch (error) {
        setToast({ message: "A slight error occurred.", type: "error" });
        logError(error, { context: "Failed to update user interactions." });
      }
      localStorage.setItem(`need_cache_${id}`, JSON.stringify(updatedNeed));
      setIsLoading(false);
      setToast({ message: "Need updated successfully.", type: "success" });
    } catch (error) {
      logError(error, { context: "Error updating need" });
      setIsLoading(false);
      setNeed(need);
      setEditedNeed({ ...need });
      setToast({ message: "Error updating need.", type: "error" });
    }
  };

  if (!need) return <ReturnableComponent />;

  const isCustomer = currentUserId === need.customerid;

  const ChatActions = () => {
    const buyerId = currentUserId;
    const sellerId = need.customerid;

    // Guard – all required values exist
    if (
      !need.id ||
      !buyerId ||
      !sellerId ||
      typeof need.price !== "number" ||
      !need.priceunit
    ) {
      return null;
    }

    return (
      <div className="flex items-center justify-between gap-5">
        <ContractProgress
          itemId={need.id}
          buyerId={buyerId}
          sellerId={sellerId}
        />

        <SignedContractBtn
          itemId={need.id}
          itemType="need"
          itemTitle={need.title}
          price={need.price}
          currency={need.priceunit}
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
            <LogoutBtn setToast={setToast} redirect={`need=${need.id}`} />
          </span>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-5 pt-10 pb-5  sticky top-0 z-10 bg-[var(--white)] text-lg flex items-center justify-between flex-wrap gap-2">
        <div
          onClick={() => router.back()}
          className="flex items-center gap-2 cursor-pointer"
        >
          <IoReturnUpBack /> <span className="text-xs">Back</span>
        </div>
        <div className="flex items-center text-[var(--dark)] gap-1 text-sm">
          <BiMessageSquareEdit className="text-xl" />
          {customerEmail ? (
            <a
              href={`mailto:${customerEmail}`}
              className="hover:underline"
              aria-label="Email customer"
            >
              {customerEmail}
            </a>
          ) : (
            <span>Loading...</span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-5 pb-10 flex max-md:flex-col gap-5">
        {/* Need Info Card */}
        <section
          className="rounded-lg border border-[var(--light)] w-full h-fit p-6 max-sm:px-5 mb-6 bg-[var(--white)]"
          style={{ maxWidth: isEditing ? "40rem" : "100%" }}
        >
          <h1 className="text-2xl max-sm:text-center text-[var(--primary)] font-bold font-poppins mb-4">
            {isEditing ? (
              <input
                value={editedNeed?.title ?? ""}
                onChange={(e) =>
                  setEditedNeed((prev) =>
                    prev ? { ...prev, title: e.target.value } : prev
                  )
                }
                className="w-full p-2 border-b-2 border-[var(--light)]  focus:outline-none focus:border-[var(--light)]"
                aria-label="Edit need title"
              />
            ) : (
              need.title
            )}
          </h1>
          <div className="flex items-center max-sm:justify-center gap-2 text-sm text-[var(--primary)] mb-4 relative">
            <GoDotFill />
            {isEditing ? (
              <div className="flex gap-2 items-center">
                <Dropdown
                  label="Category"
                  onSelect={handleCategorySelect} // MODIFIED: Use new handler
                  isSearchable
                  placeholder="Search or select category..."
                />
                <input
                  type="text"
                  value={editedNeed?.category ?? ""}
                  onChange={handleCategoryInputChange} // ADDED: Handle custom input
                  onFocus={() => setShowTypePopup(!!editedNeed?.category)} // ADDED: Show popup if category exists
                  placeholder="Enter or select a category"
                  className="flex-[1] h-full outline-none"
                  ref={inputRef}
                />
                {showTypePopup && (
                  <div className="absolute z-20 bottom-full bg-[var(--white)] border border-[var(--light)] rounded-xl text-[var(--dark)] shadow-xl p-2">
                    <p className="text-xs mb-2 text-[var(--black)]">
                      This is a?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleTypeSelect(true)}
                        className={`text-xs underline ${
                          editedNeed?.is_service === true
                            ? "text-[var(--accent)] font-bold"
                            : ""
                        }`}
                      >
                        Service
                      </button>
                      <button
                        onClick={() => handleTypeSelect(false)}
                        className={`text-xs underline ${
                          editedNeed?.is_service === false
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
              need.category
            )}
          </div>
          <div className="max-sm:text-center">
            {isEditing ? (
              <textarea
                value={editedNeed?.description ?? ""}
                onChange={(e) =>
                  setEditedNeed((prev) =>
                    prev ? { ...prev, description: e.target.value } : prev
                  )
                }
                className="w-full p-3 border border-[var(--light)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--light)]"
                rows={4}
                aria-label="Edit need description"
              />
            ) : (
              <p className="text-[var(--dark)]">{need.description}</p>
            )}
          </div>
          <div className="mt-10">
            <div className="text-sm">
              <span className="font-medium text-[var(--primary)]">Price: </span>
              {isEditing ? (
                <>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={editedNeed?.price ?? 0}
                      onChange={(e) =>
                        setEditedNeed((prev) =>
                          prev
                            ? { ...prev, price: Number(e.target.value) }
                            : prev
                        )
                      }
                      className="p-2 border-b-2 border-[var(--light)] w-1/2 focus:outline-none focus:border-[var(--light)]"
                      aria-label="Edit price"
                    />
                    <input
                      value={editedNeed?.priceunit ?? ""}
                      onChange={(e) =>
                        setEditedNeed((prev) =>
                          prev ? { ...prev, priceunit: e.target.value } : prev
                        )
                      }
                      className="p-2 border-b-2 border-[var(--light)] w-1/2 focus:outline-none focus:border-[var(--light)]"
                      aria-label="Edit price unit"
                    />
                  </div>
                </>
              ) : (
                `${displayPrice} ${need.priceunit}`
              )}
            </div>
            <div className="text-sm mt-2">
              <span className="font-medium text-[var(--primary)]">
                Location:{" "}
              </span>
              {isEditing ? (
                <input
                  value={editedNeed?.location ?? ""}
                  onChange={(e) =>
                    setEditedNeed((prev) =>
                      prev ? { ...prev, location: e.target.value } : prev
                    )
                  }
                  className="p-2 border-b-2 border-[var(--light)] w-full focus:outline-none focus:border-[var(--light)]"
                  aria-label="Edit location"
                />
              ) : (
                `@${need.location}`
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
                  Tag: {need.tags?.join(", ") || "No tags"}
                </p>
              )}
            </div>
          </div>
          {/* Edit Buttons for Customer */}
          {isCustomer && (
            <div className="flex gap-4 mt-6">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-[var(--primary)] text-[var(--white)] px-6 py-2 rounded-full cursor-pointer hover:opacity-[.75] transition-all"
                  aria-label="Edit need"
                >
                  Edit Need
                </button>
              ) : (
                <>
                  <button
                    onClick={saveEdit}
                    className="bg-[var(--primary)] flex items-center gap-2 cursor-pointer text-[var(--white)] px-6 py-2 rounded-full hover:opacity-[.75] transition-all"
                    aria-label="Save update"
                  >
                    Save Update{" "}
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
                      setEditedNeed({ ...need });
                      setTagsText(need?.tags?.join(", ") || "");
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

        {/* Chat Section */}
        {!isCustomer && user && (
          <section className="bg-[var(--white)] h-fit rounded-lg border max-sm:w-full w-lg  border-[var(--light)] p-6">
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
            <div className="sticky bottom-5 pt-4 flex flex-col gap-5">
              <ChatActions />
              <div className="flex items-center gap-2 text-sm">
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
          </section>
        )}
      </main>
      {user && <NotificationIcon userId={user?.id ?? null} />}
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this message?"
        onCancel={() => {
          setIsConfirm(false);
          setMessageToDelete(null);
        }}
        loading={isLoadingDelete}
        onContinue={() => deleteMessage(messageToDelete!)}
      />
    </div>
  );
}
