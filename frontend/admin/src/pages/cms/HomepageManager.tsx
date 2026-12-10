import { useState, useEffect } from 'react';
import { adminFetch } from '../../lib/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function HomepageManager() {
  const [banners, setBanners] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  
  // New Banner Form State
  const [bannerForm, setBannerForm] = useState({
    title: '', subtitle: '', buttonText: '', buttonLink: '', image: { url: '' }, homepageSection: 'hero'
  });

  // New Announcement Form State
  const [announcementText, setAnnouncementText] = useState('');

  const fetchCMS = async () => {
    try {
      const bRes = await adminFetch(`${API_URL}/cms/banners`);
      const bData = await bRes.json();
      if (bData.success) setBanners(bData.data || []);

      const aRes = await adminFetch(`${API_URL}/cms/announcements`);
      const aData = await aRes.json();
      if (aData.success) setAnnouncements(aData.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCMS();
  }, []);

  const handleBannerSubmit = async (e: any) => {
    e.preventDefault();
    try {
      await adminFetch(`${API_URL}/cms/banners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bannerForm)
      });
      setBannerForm({ title: '', subtitle: '', buttonText: '', buttonLink: '', image: { url: '' }, homepageSection: 'hero' });
      fetchCMS();
    } catch (err) {
      console.error(err);
    }
  };

  const handleBannerDelete = async (id: string) => {
    if (confirm('Delete banner?')) {
      await adminFetch(`${API_URL}/cms/banners/${id}`, { method: 'DELETE' });
      fetchCMS();
    }
  };

  const handleAnnouncementAdd = async () => {
    if (!announcementText) return;
    const newArr = [...announcements, { text: announcementText, isActive: true }];
    try {
      await adminFetch(`${API_URL}/cms/announcements`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcementBar: newArr })
      });
      setAnnouncementText('');
      fetchCMS();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAnnouncementDelete = async (index: number) => {
    const newArr = announcements.filter((_, i) => i !== index);
    try {
      await adminFetch(`${API_URL}/cms/announcements`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcementBar: newArr })
      });
      fetchCMS();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12">
      <h1 className="text-2xl font-bold">Homepage CMS</h1>

      {/* Announcements Section */}
      <section className="bg-white p-6 shadow rounded">
        <h2 className="text-xl font-bold border-b pb-2 mb-4">Announcement Bar</h2>
        <div className="flex gap-4 mb-4">
          <input 
            value={announcementText} 
            onChange={e => setAnnouncementText(e.target.value)} 
            placeholder="e.g. Free shipping on orders over ₹2000" 
            className="flex-1 border p-2 rounded" 
          />
          <button onClick={handleAnnouncementAdd} className="bg-black text-white px-4 py-2 rounded">Add</button>
        </div>
        <ul className="space-y-2">
          {announcements.map((a: any, i) => (
            <li key={i} className="flex justify-between items-center bg-gray-50 p-3 rounded border">
              <span>{a.text}</span>
              <button onClick={() => handleAnnouncementDelete(i)} className="text-red-500">Delete</button>
            </li>
          ))}
        </ul>
      </section>

      {/* Banners Section */}
      <section className="bg-white p-6 shadow rounded">
        <h2 className="text-xl font-bold border-b pb-2 mb-4">Banners</h2>
        
        {/* Add Banner Form */}
        <form onSubmit={handleBannerSubmit} className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 p-4 rounded border">
          <div><label className="block text-sm">Title</label><input required value={bannerForm.title} onChange={e => setBannerForm({...bannerForm, title: e.target.value})} className="w-full border p-2 rounded" /></div>
          <div><label className="block text-sm">Subtitle</label><input value={bannerForm.subtitle} onChange={e => setBannerForm({...bannerForm, subtitle: e.target.value})} className="w-full border p-2 rounded" /></div>
          <div><label className="block text-sm">Button Text</label><input value={bannerForm.buttonText} onChange={e => setBannerForm({...bannerForm, buttonText: e.target.value})} className="w-full border p-2 rounded" /></div>
          <div><label className="block text-sm">Button Link</label><input value={bannerForm.buttonLink} onChange={e => setBannerForm({...bannerForm, buttonLink: e.target.value})} className="w-full border p-2 rounded" /></div>
          <div>
            <label className="block text-sm mb-1">Upload Banner Image</label>
            <input
              type="file"
              accept="image/*"
              required={!bannerForm.image.url}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    setBannerForm((prev) => ({ ...prev, image: { url: reader.result as string } }));
                  }
                };
                reader.readAsDataURL(file);
              }}
              className="w-full border p-1.5 rounded bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-sm">Target Homepage Section</label>
            <select value={bannerForm.homepageSection} onChange={e => setBannerForm({...bannerForm, homepageSection: e.target.value})} className="w-full border p-2 rounded">
              <option value="hero">Hero (Top Carousel)</option>
              <option value="trust">Trust Strip</option>
              <option value="category">Shop by Category</option>
              <option value="promo">Promo Banners (50% OFF / New Arrivals / Festive)</option>
              <option value="bestsellers">Our Best Sellers</option>
              <option value="atelier">The Surat Atelier</option>
              <option value="occasion">Shop by Occasion</option>
              <option value="colour">The Colour Story</option>
              <option value="spotlight">Jewellery Spotlight</option>
              <option value="lookbook">Shop The Look (Lookbook Pair)</option>
              <option value="featured">Featured Collections</option>
              <option value="trending">Trending Section</option>
              <option value="bottom">Bottom / Footer Banner</option>
            </select>
          </div>
          <div className="col-span-1 sm:col-span-2 flex justify-end">
            <button type="submit" className="bg-black text-white px-4 py-2 rounded">Add Banner</button>
          </div>
        </form>

        {/* Live Customer Website Preview */}
        <div className="border rounded-xl p-4 bg-[#FFF8F3] space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E1C2A]">
            Live Preview ({bannerForm.homepageSection.toUpperCase()})
          </p>
          <div className="relative h-36 rounded-lg overflow-hidden bg-gradient-to-r from-[#4F1420] via-[#5E1824] to-[#6E1C2A] text-[#FFF8F3] p-5 flex flex-col justify-center">
            {bannerForm.image.url && (
              <img
                src={bannerForm.image.url}
                alt="Preview"
                className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-75 pointer-events-none"
              />
            )}
            <div className="relative z-10 max-w-md">
              <p className="font-serif text-2xl leading-tight">{bannerForm.title || 'Section Title'}</p>
              <p className="text-xs text-[#F4DCCB] mt-1">{bannerForm.subtitle || 'Section subtitle preview'}</p>
              {bannerForm.buttonText && (
                <span className="inline-block mt-3 px-4 py-1 rounded-full border border-[#FFF8F3]/80 text-xs">
                  {bannerForm.buttonText} →
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Banner List */}
        <div className="grid grid-cols-2 gap-4">
          {banners.map((b: any) => (
            <div key={b._id} className="border rounded overflow-hidden flex flex-col">
              <img src={b.image?.url} alt="" className="h-32 object-cover w-full" />
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold">{b.title}</h3>
                  <p className="text-sm text-gray-500">{b.subtitle}</p>
                  <p className="text-xs bg-gray-200 inline-block px-2 rounded mt-2">{b.homepageSection.toUpperCase()}</p>
                </div>
                <button onClick={() => handleBannerDelete(b._id)} className="text-red-500 mt-4 text-left">Delete Banner</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Storefront Sections Quick Controls */}
      <section className="bg-white p-6 rounded-lg shadow space-y-4">
        <h2 className="text-xl font-bold border-b pb-2">Storefront Sections</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'hero', label: 'Hero Carousel', desc: 'Top rotating 4-slide storefront banner' },
            { key: 'trust', label: 'Trust Strip', desc: '5-column shipping, UPI & support bar' },
            { key: 'category', label: 'Shop by Category', desc: 'Women & Men circular category rails' },
            { key: 'promo', label: '3 Promo Banners', desc: '50% OFF, New Arrivals & Festive Edit' },
            { key: 'bestsellers', label: 'Our Best Sellers', desc: 'Top 6 published products by gender' },
            { key: 'atelier', label: 'The Surat Atelier', desc: 'Editorial craft & heritage showcase' },
            { key: 'occasion', label: 'Shop by Occasion', desc: 'Festive, Wedding, Daily & Evening edits' },
            { key: 'colour', label: 'The Colour Story', desc: 'Interactive palette filter & product rail' },
            { key: 'spotlight', label: 'Jewellery Spotlight', desc: 'Imitation jewellery feature section' },
          ].map((sec) => {
            const count = banners.filter((b: any) => b.homepageSection === sec.key).length;
            return (
              <div key={sec.key} className="border rounded-lg p-4 flex flex-col justify-between gap-3 bg-[#FFF9F3]">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#4A0E17]">{sec.label}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#F4DCC8] text-[#4A0E17] font-medium">
                      {count} active
                    </span>
                  </div>
                  <p className="text-xs text-[#6F5650] mt-1">{sec.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBannerForm((prev) => ({ ...prev, homepageSection: sec.key }));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-xs font-semibold text-[#6E1C2A] hover:underline text-left"
                >
                  + Add / Edit {sec.label} →
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
