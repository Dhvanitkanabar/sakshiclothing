import { useState, useEffect, useCallback } from 'react';
import { Star, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { adminFetch, safeJson } from '../../lib/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function ReviewsModeration() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`${API_URL}/reviews/admin`);
      const data = await safeJson(res);
      if (res.ok && data.success) {
        setReviews(Array.isArray(data.data) ? data.data : []);
      } else {
        toast.error(data.message || 'Failed to load reviews');
      }
    } catch {
      toast.error('Network error loading reviews');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleStatus = async (id: string, isApproved: boolean) => {
    try {
      const res = await adminFetch(`${API_URL}/reviews/admin/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isApproved }),
      });
      const data = await safeJson(res);
      if (res.ok && data.success) {
        toast.success(isApproved ? 'Review approved' : 'Review rejected');
        fetchReviews();
      } else {
        toast.error(data.message || 'Failed to update review');
      }
    } catch {
      toast.error('Network error updating review');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
          <Star className="text-gray-900" fill="currentColor" /> Reviews Moderation
        </h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto touch-rail">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-6 py-4 font-semibold text-gray-900">Product</th>
              <th className="px-6 py-4 font-semibold text-gray-900">Customer</th>
              <th className="px-6 py-4 font-semibold text-gray-900">Rating & Comment</th>
              <th className="px-6 py-4 font-semibold text-gray-900">Status</th>
              <th className="px-6 py-4 font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">Loading...</td></tr>
            ) : reviews.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-gray-500">No reviews found</td></tr>
            ) : reviews.map(r => (
              <tr key={r._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900 w-1/5">{r.product?.name || 'Unknown'}</td>
                <td className="px-6 py-4 text-gray-500 w-1/5">{r.customer?.fullName || 'Unknown'}</td>
                <td className="px-6 py-4 w-2/5">
                  <div className="flex text-amber-500 mb-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={14} fill={i < r.rating ? "currentColor" : "none"} />
                    ))}
                  </div>
                  <p className="font-bold text-gray-900 text-xs mb-1">{r.title}</p>
                  <p className="text-gray-600 text-xs">{r.comment}</p>
                </td>
                <td className="px-6 py-4">
                  {r.isApproved ? (
                    <span className="px-2 py-1 text-[10px] font-bold rounded-full bg-green-100 text-green-700 uppercase tracking-wider">Approved</span>
                  ) : (
                    <span className="px-2 py-1 text-[10px] font-bold rounded-full bg-red-100 text-red-700 uppercase tracking-wider">Rejected</span>
                  )}
                </td>
                <td className="px-6 py-4 flex gap-2">
                  {!r.isApproved ? (
                    <button onClick={() => handleStatus(r._id, true)} className="text-green-600 hover:bg-green-50 p-2 rounded-lg" title="Approve">
                      <CheckCircle size={18} />
                    </button>
                  ) : (
                    <button onClick={() => handleStatus(r._id, false)} className="text-red-600 hover:bg-red-50 p-2 rounded-lg" title="Reject">
                      <XCircle size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
