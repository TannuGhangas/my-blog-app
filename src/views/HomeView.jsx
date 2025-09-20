import React from 'react';
import PostCard from '../components/PostCard';


const NOTICE_CATEGORY = 'Announcements';


const HomeView = ({ posts, categories, selectedCategory, setSelectedCategory, onCreate, onRead, onEdit, onDelete, userUid, isAdmin }) => {
const approvedPosts = posts.filter(p => p.approved);
const announcements = approvedPosts.filter(p => p.category === NOTICE_CATEGORY);
const regularPosts = approvedPosts.filter(p => p.category !== NOTICE_CATEGORY && (selectedCategory === 'All' ? true : p.category === selectedCategory));


return (
<div className="p-4 md:p-8">
{announcements.length > 0 && (
<div className="bg-gradient-to-r from-indigo-100 to-blue-100 border border-indigo-200 text-indigo-800 p-6 rounded-2xl shadow-lg mb-8">
<h2 className="text-2xl font-extrabold mb-4 flex items-center">Announcements</h2>
<div className="space-y-4">
{announcements.map(post => (
<div key={post.id} className="p-4 bg-white rounded-lg shadow-sm border border-indigo-100">
<h3 className="text-lg font-bold text-indigo-700">{post.title}</h3>
<p className="text-sm text-gray-600 mt-1">{post.content}</p>
</div>
))}
</div>
</div>
)}


<div className="flex flex-col md:flex-row justify-between items-center mb-6">
<h2 className="text-3xl font-extrabold text-gray-900 mb-4 md:mb-0">Latest Posts</h2>
<div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-4 w-full md:w-auto">
<select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="w-full md:w-auto px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm">
{categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
</select>
<button onClick={onCreate} className="w-full md:w-auto bg-blue-600 text-white font-medium py-2 px-6 rounded-lg shadow-lg">Create New Post</button>
</div>
</div>


<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
{regularPosts.length > 0 ? regularPosts.map(post => (
<PostCard key={post.id} post={post} onRead={onRead} onEdit={onEdit} onDelete={onDelete} canEdit={(post.authorUid === userUid) || isAdmin} />
)) : (
<div className="col-span-full text-center text-gray-500 py-12">No posts found in this category. Be the first to post!</div>
)}
</div>
</div>
);
};


export default HomeView;