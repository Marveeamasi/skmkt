import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";
import { MdOutlinePhotoCamera } from "react-icons/md";
import { IoIosRemoveCircleOutline } from "react-icons/io";
import moment from "moment";
import Image from "next/image";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { logError } from "@/utils/logError";
import { Toast } from "@/types";
import Confirm from "@/components/Confirm";

interface Testimonial {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
}

interface StoriesProps {
  setToast: (toast: Toast | null) => void;
}

const Stories = ({ setToast }: StoriesProps) => {
  const router = useRouter();
  const { user } = useUser();
  const currentUserId = user?.id || "";
  const [newTestimonialContent, setNewTestimonialContent] = useState<string>("");
  const [newTestimonialImage, setNewTestimonialImage] = useState<File | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [testimonialToDelete, setTestimonialToDelete] = useState<string | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    data: testimonialsData,
    error: testimonialsError,
    mutate: mutateTestimonials,
  } = useSupabaseQuery<Testimonial[]>(
    `testimonials:all`,
    async () => {
      const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!currentUserId,
      subscription: { table: "testimonials", event: "*" },
    }
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!user) {
        router.push("/login?community");
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [user, router]);

  useEffect(() => {
    if (testimonialsError) {
      logError(testimonialsError, { context: "Error fetching testimonials" });
      setToast({ message: "Error fetching testimonials.", type: "error" });
    }
  }, [testimonialsError, setToast]);

  const handleCameraClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleTestimonialSubmit = async () => {
    if (!user) {
      setToast({
        message: "Please log in to submit a testimonial.",
        type: "info",
      });
      router.push("/login?community");
      return;
    }
    if (!newTestimonialContent.trim() && !newTestimonialImage) {
      setToast({
        message: "Please provide a write-up or an image.",
        type: "error",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl: string | null = null;
      if (newTestimonialImage) {
        const formData = new FormData();
        formData.append("file", newTestimonialImage);
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (!response.ok) {
          throw new Error("Failed to upload image");
        }
        const { url } = await response.json();
        imageUrl = url;
      }

      const { error: insertError } = await supabase
        .from("testimonials")
        .insert([
          {
            user_id: user.id,
            content: newTestimonialContent.trim() || null,
            image_url: imageUrl,
          },
        ]);

      if (insertError) {
        if (imageUrl) {
          await fetch("/api/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: imageUrl }),
          });
        }
        throw insertError;
      }

      setToast({
        message: "Testimonial submitted successfully!",
        type: "success",
      });
      setNewTestimonialContent("");
      setNewTestimonialImage(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      mutateTestimonials();
    } catch (error) {
      logError(error, { context: "Error submitting testimonial" });
      setToast({ message: "Error submitting testimonial.", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteTestimonial = async (
    testimonialId: string,
    imageUrl: string | null
  ) => {
    if (!user) {
      setToast({
        message: "Please log in to delete a testimonial.",
        type: "info",
      });
      return;
    }
    if (!isConfirm) {
      setIsConfirm(true);
      setTestimonialToDelete(testimonialId);
      return;
    }

    try {
      setIsSubmitting(true);
      const { error } = await supabase
        .from("testimonials")
        .delete()
        .eq("id", testimonialId)
        .eq("user_id", user.id);
      if (error) throw error;

      if (imageUrl) {
        await fetch("/api/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: imageUrl }),
        });
      }

      setToast({ message: "Testimonial deleted successfully.", type: "success" });
      mutateTestimonials();
    } catch (error) {
      logError(error, { context: "Error deleting testimonial" });
      setToast({ message: "Error deleting testimonial.", type: "error" });
    } finally {
      setIsSubmitting(false);
      setIsConfirm(false);
      setTestimonialToDelete(null);
    }
  };

  return (
    <section className="bg-[var(--white)] rounded-lg sm:border sm:border-[var(--light)] p-6 max-sm:px-0">
      {user && (
        <div className="mb-6 p-4 bg-[var(--secondary)] rounded-lg">
          <h2 className="text-lg font-semibold max-sm:text-center text-[var(--primary)] mb-4">
            Share Your Story
          </h2>
          <div className="flex items-center gap-2 flex-col sm:flex-row">
            <input
              type="text"
              value={newTestimonialContent}
              onChange={(e) => setNewTestimonialContent(e.target.value)}
              placeholder="Share your experience (optional)..."
              className="flex-1 p-3 py-2 border border-[var(--light)] bg-[var(--white)] rounded-full focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              aria-label="Testimonial write-up"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleCameraClick}
                className="text-[var(--primary)] hover:text-[var(--black)] transition-colors"
                aria-label="Upload image"
              >
                <MdOutlinePhotoCamera size={24} />
              </button>
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={(e) => setNewTestimonialImage(e.target.files?.[0] || null)}
                className="hidden"
                aria-label="Upload payment screenshot"
              />
              <button
                onClick={handleTestimonialSubmit}
                disabled={
                  isSubmitting ||
                  (!newTestimonialContent.trim() && !newTestimonialImage)
                }
                className="bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-full border border-[var(--light)] disabled:cursor-not-allowed transition-all"
                aria-label="Submit testimonial"
              >
                {isSubmitting ? "Submitting..." : "Share"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="max-h-[600px] overflow-y-auto">
        {testimonialsData && testimonialsData.length > 0 ? (
          testimonialsData.map((testimonial) => (
            <div
              key={testimonial.id}
              className="mb-4 p-4 bg-[var(--light)] rounded-lg relative"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--black)]">
                  From: {testimonial.user_id}
                </p>
                {testimonial.user_id === currentUserId && (
                  <IoIosRemoveCircleOutline
                    onClick={() =>
                      deleteTestimonial(testimonial.id, testimonial.image_url)
                    }
                    className="text-[var(--dark)] text-2xl hover:text-[var(--primary)] transition-colors cursor-pointer"
                    aria-label="Delete testimonial"
                  />
                )}
              </div>
              {testimonial.content && (
                <p className="text-sm text-[var(--black)] mt-2">
                  {testimonial.content}
                </p>
              )}
              {testimonial.image_url && (
                <div className="mt-2">
                  <Image
                    src={testimonial.image_url}
                    alt="Testimonial screenshot"
                    width={300}
                    height={200}
                    className="rounded-lg object-contain"
                  />
                </div>
              )}
              <p className="text-xs text-[var(--dark)] mt-2">
                {moment(testimonial.created_at).fromNow()}
              </p>
            </div>
          ))
        ) : (
          <p className="text-center text-[var(--dark)]">No testimonials yet.</p>
        )}
      </div>
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this testimonial?"
        onCancel={() => {
          setIsConfirm(false);
          setTestimonialToDelete(null);
        }}
        loading={isSubmitting}
        onContinue={() => {
          if (testimonialToDelete) {
            const testimonial = testimonialsData?.find(
              (t) => t.id === testimonialToDelete
            );
            deleteTestimonial(testimonialToDelete, testimonial?.image_url || null);
          }
        }}
      />
    </section>
  );
};

export default Stories;