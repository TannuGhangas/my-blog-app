import React from 'react';


const PostCard = ({ post, onRead, onEdit, onDelete, canEdit }) => {
return (
<div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 transform transition-transform hover:scale-[1.02] duration-300">
<div className="flex justify-between items-start mb-2">
<h3 className="text-xl font-bold text-gray-800">{post.title}</h3>
{post.approved === false && (
<span className="text-sm font-semibold text-orange-600 bg-orange-100 px-3 py-1 rounded-full whitespace-nowrap">Pending Approval</span>
)}
</div>
<p className="text-sm text-gray-500 mb-2">By <span className="font-semibold text-gray-700">{post.authorName}</span> in <span className="font-semibold text-blue-600">{post.category}</span></p>
<p className="text-gray-700 line-clamp-3 mb-4">{post.content}</p>
<div className="flex justify-between items-center mt-4">
<button onClick={() => onRead(post)} className="text-indigo-600 hover:text-indigo-800 font-medium">Read More →</button>
{canEdit && (
<div className="flex space-x-2">
<button onClick={() => onEdit(post)} className="p-2 rounded-full bg-yellow-100 text-yellow-600 hover:bg-yellow-200">Edit</button>
<button onClick={() => onDelete(post)} className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200">Delete</button>
</div>
)}
</div>
</div>
);
};


export default PostCard;