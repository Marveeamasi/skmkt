"use client";
import { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { supabase } from "@/lib/supabase";
import { User } from "@/types/index";
import Image from "next/image";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface Visit {
  id: string;
  vendor_id: string;
  visitor_ip: string;
  country?: string;
  city?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  visitor_email?: string;
  visitor_title?: string;
  visit_timestamp: string;
  is_unique: boolean;
}

interface LoyalistInfo {
  id: string;
  vendor_id: string;
  loyalist_id: string;
  loyalist_title?: string;
  loyalist_banner?: { type: string; url: string };
  updated_at: string;
}

interface AnalyticsCardProps {
  vendor: User;
  brandStyles: {
    primary: string;
    accent: string;
    body_background: string;
    body_text: string;
    body: string;
    topbar_background: string;
    topbar_text: string;
  };
  onClose: () => void;
}

export default function AnalyticsCard({ vendor, brandStyles, onClose }: AnalyticsCardProps) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loyalistsInfo, setLoyalistsInfo] = useState<LoyalistInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        // Fetch visits
        const { data: visitsData, error: visitsError } = await supabase
          .from("visits_analytics")
          .select("*")
          .eq("vendor_id", vendor.id)
          .order("visit_timestamp", { ascending: false });
        
        if (visitsError) throw visitsError;
        setVisits(visitsData || []);

        // Fetch loyalists info
        const { data: loyalistsData, error: loyalistsError } = await supabase
          .from("loyalists_info")
          .select("*")
          .eq("vendor_id", vendor.id);
        
        if (loyalistsError) throw loyalistsError;
        setLoyalistsInfo(loyalistsData || []);
      } catch (error) {
        console.error("Error fetching analytics:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [vendor.id]);

  // Process data for charts
  const dailyVisits = visits.reduce((acc: { [key: string]: { unique: number; total: number } }, visit) => {
    const date = new Date(visit.visit_timestamp).toLocaleDateString();
    acc[date] = acc[date] || { unique: 0, total: 0 };
    acc[date].total += 1;
    if (visit.is_unique) acc[date].unique += 1;
    return acc;
  }, {});

  const chartData = {
    labels: Object.keys(dailyVisits).slice(-7), // Last 7 days
    datasets: [
      {
        label: "Total Visits",
        data: Object.values(dailyVisits).slice(-7).map((d) => d.total),
        backgroundColor: brandStyles.primary + "80",
        borderColor: brandStyles.primary,
        borderWidth: 1,
      },
      {
        label: "Unique Visits",
        data: Object.values(dailyVisits).slice(-7).map((d) => d.unique),
        backgroundColor: brandStyles.accent + "80",
        borderColor: brandStyles.accent,
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" as const },
      title: { display: true, text: "Daily Visits (Last 7 Days)" },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  return (
    <div
      className="h-[80vh] max-sm:h-[90vh] top-[50%] border-2 border-[var(--dark)] transition-all w-full duration-300 ease-in-out left-[50%] fixed rounded-2xl overflow-y-auto max-w-[90%] z-[11111] flex flex-col p-6"
      style={{background: brandStyles.topbar_background, color:brandStyles.topbar_text, transform: "translate(-50%, -50%)", fontFamily: brandStyles.body }}
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold" style={{ color: brandStyles.primary }}>
          Analytics Dashboard
        </h2>
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium hover:opacity-80 transition"
          style={{
            background: brandStyles.accent,
            color: brandStyles.body_text,
            borderRadius: "8px",
          }}
        >
          Close
        </button>
      </div>

      {loading ? (
        <p>Loading analytics...</p>
      ) : (
        <div className="space-y-8">
          {/* Daily Visits Chart */}
          <div className="p-4 border rounded-lg" style={{ borderColor: brandStyles.accent }}>
            <Bar data={chartData} options={chartOptions} />
          </div>

          {/* Visitor Details */}
          <div className="p-4 border rounded-lg" style={{ borderColor: brandStyles.accent }}>
            <h3 className="text-xl font-semibold mb-4" style={{ color: brandStyles.primary }}>
              Visitor Details
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${brandStyles.accent}` }}>
                    <th className="p-2 text-left">IP</th>
                    <th className="p-2 text-left">Location</th>
                    <th className="p-2 text-left">Email</th>
                    <th className="p-2 text-left">Title</th>
                    <th className="p-2 text-left">Date</th>
                    <th className="p-2 text-left">Unique</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.map((visit) => (
                    <tr key={visit.id} style={{ borderBottom: `1px solid ${brandStyles.accent}20` }}>
                      <td className="p-2">{visit.visitor_ip}</td>
                      <td className="p-2">
                        {visit.city && visit.country
                          ? `${visit.city}, ${visit.region}, ${visit.country}`
                          : "Unknown"}
                      </td>
                      <td className="p-2">{visit.visitor_email || "N/A"}</td>
                      <td className="p-2">{visit.visitor_title || "N/A"}</td>
                      <td className="p-2">
                        {new Date(visit.visit_timestamp).toLocaleString()}
                      </td>
                      <td className="p-2">{visit.is_unique ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Loyalists Info */}
          <div className="p-4 border rounded-lg" style={{ borderColor: brandStyles.accent }}>
            <h3 className="text-xl font-semibold mb-4" style={{ color: brandStyles.primary }}>
              Loyalists
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${brandStyles.accent}` }}>
                    <th className="p-2 text-left">Title</th>
                    <th className="p-2 text-left">Banner</th>
                    <th className="p-2 text-left">Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {loyalistsInfo.map((loyalist) => (
                    <tr key={loyalist.id} style={{ borderBottom: `1px solid ${brandStyles.accent}20` }}>
                      <td className="p-2">{loyalist.loyalist_title || "N/A"}</td>
                      <td className="p-2">
                        {loyalist.loyalist_banner?.url ? (
                          <Image
                            src={loyalist.loyalist_banner.url}
                            alt="Loyalist Banner"
                            className="w-16 h-16 object-cover rounded"
                          />
                        ) : (
                          "N/A"
                        )}
                      </td>
                      <td className="p-2">
                        {new Date(loyalist.updated_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
