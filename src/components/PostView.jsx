import React, { useEffect, useState } from 'react';
import { collection, query, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';


const PostView = ({ post, onBack, user, isAdmin }) => {
const [comments, setComments] = useState([]);
const [commentInput, setCommentInput] = useState('');


useEffect(() => {
if (!post) return;
const commentsRef = collection(db, `posts/${post.id}/comments`);
const q = query(commentsRef);
const unsub = onSnapshot(q, (snap) => {
const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() }));
// sort by createdAt if available
fetched.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
setComments(fetched);
});
return () => unsub();
}, [post]);


const handleCommentSubmit = async (e) => {
e.preventDefault();
if (!commentInput.trim()) return;
try {
    await addDoc(collection(db, `posts/${post.id}/comments`), {
    text: commentInput.trim(),
    authorUid: user.uid,
    authorName: isAdmin ? 'Admin' : `User-${user.uid.slice(0,6)}`,
    createdAt: serverTimestamp(),
    });
    setCommentInput('');
    } catch (err) {
    console.error('Comment submit error', err);
    }
    };
    
    
    return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
    <button onClick={onBack} className="text-gray-600 hover:text-gray-800 font-medium mb-6">← Back to all posts</button>
    <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200">
    <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{post.title}</h1>
    <p className="text-lg text-gray-600 mb-4">By <span className="font-semibold text-gray-800">{post.authorName}</span> in <span className="font-semibold text-blue-600">{post.category}</span></p>
    <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed border-t border-b py-6 my-6">
    {post.content.split('\n').map((p, i) => <p key={i}>{p}</p>)}
    </div>
    
    
    <div className="mt-8">
    <h3 className="text-2xl font-bold mb-4">Comments</h3>
    <form onSubmit={handleCommentSubmit}>
    <textarea value={commentInput} onChange={(e) => setCommentInput(e.target.value)} className="w-full p-4 border border-gray-300 rounded-lg" placeholder="Write a comment..." rows={4} />
    <div className="flex justify-end mt-4">
    <button type="submit" className="bg-green-600 text-white font-medium py-2 px-6 rounded-lg">Submit Comment</button>
    </div>
    </form>
    <div className="mt-8 space-y-6">
{comments.length > 0 ? comments.map(c => (
<div key={c.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
<p className="font-semibold text-gray-900 mb-1">{c.authorName}</p>
<p className="text-gray-700">{c.text}</p>
</div>
)) : (
<div className="text-gray-500 text-center">No comments yet. Be the first to reply!</div>
)}
</div>
</div>
</div>
</div>
);
};


export default PostView;