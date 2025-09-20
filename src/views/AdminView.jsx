import React from 'react';
import { setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';


const AdminView = ({ posts, onDelete, onApprove }) => {
const pending = posts.filter(p => !p.approved).sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));


const approve = async (postId) => {
try {
await setDoc(doc(db, 'posts', postId), { approved: true }, { merge: true });
onApprove && onApprove(postId);
} catch (err) { console.error('Approve error', err); }
};


return (
<div className="p-4 md:p-8">
<h2 className="text-3xl font-bold text-gray-900 mb-6">Admin Dashboard</h2>
<div className="space-y-8">
<div>
<h3 className="text-2xl font-semibold text-gray-800 mb-4">Pending Posts ({pending.length})</h3>
{pending.length === 0 ? (
<div className="bg-white p-6 rounded-2xl shadow-lg text-center text-gray-500">No new posts require approval.</div>
) : (
<div className="overflow-x-auto bg-white rounded-2xl shadow-lg">
<table className="min-w-full divide-y divide-gray-200">
<thead className="bg-gray-50">
<tr>
<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Author</th>
<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
<th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
</tr>
</thead>
<tbody className="bg-white divide-y divide-gray-200">
{pending.map(post => (
<tr key={post.id}>
<td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{post.title}</td>
<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{post.authorName}</td>
<td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{post.category}</td>
<td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
<button onClick={() => approve(post.id)} className="bg-green-100 text-green-700 p-2 rounded-full hover:bg-green-200 mr-2">Approve</button>
<button onClick={() => onDelete(post)} className="bg-red-100 text-red-700 p-2 rounded-full hover:bg-red-200">Delete</button>
</td>
</tr>
))}
</tbody>
</table>
</div>
)}
</div>
</div>
</div>
);
};


export default AdminView;