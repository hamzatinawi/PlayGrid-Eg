import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gamepad2, GitCompare, X } from 'lucide-react';
import api from '../../api/client';

/**
 * Side-by-side 2-product specification and provenance comparison modal.
 */
export default function ProductCompareModal({ leftId, rightId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!leftId || !rightId) return;
    setLoading(true);
    setError('');
    api
      .get('/products/compare', { params: { left_id: leftId, right_id: rightId } })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || 'Could not load comparison.'))
      .finally(() => setLoading(false));
  }, [leftId, rightId]);

  if (!leftId || !rightId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl bg-[#0d1424] border border-cyan-500/40 shadow-2xl p-6 sm:p-8 space-y-6 my-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <GitCompare className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-extrabold text-white">Side-by-Side Product Comparison</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading && <div className="py-12 text-center text-sm text-slate-400">Comparing specifications…</div>}
        {error && !loading && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-sm text-rose-200">{error}</div>
        )}

        {data && !loading && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[data.left, data.right].map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#090d16] border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <Gamepad2 className="w-7 h-7 text-slate-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-mono text-cyan-400 uppercase">
                      {item.platform} · {item.condition.replace('_', ' ')}
                    </span>
                    <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-sm font-extrabold font-mono text-emerald-300">
                        {item.price_egp.toLocaleString()} EGP
                      </span>
                      <Link
                        to={`/store/${item.id}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
                      >
                        Details <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#090d16] text-slate-400 font-mono uppercase">
                  <tr>
                    <th className="px-4 py-3">Specification</th>
                    <th className="px-4 py-3 text-cyan-300">{data.left.title}</th>
                    <th className="px-4 py-3 text-violet-300">{data.right.title}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {data.rows.map((row) => (
                    <tr key={row.attribute} className="hover:bg-slate-900/40">
                      <td className="px-4 py-3 font-semibold text-slate-300">{row.attribute}</td>
                      <td
                        className={`px-4 py-3 font-mono ${
                          row.highlight === 'left' ? 'text-emerald-300 font-bold' : 'text-slate-200'
                        }`}
                      >
                        {row.left_value}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono ${
                          row.highlight === 'right' ? 'text-emerald-300 font-bold' : 'text-slate-200'
                        }`}
                      >
                        {row.right_value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
