import React, { useState, useEffect } from 'react';
import { addDoc, collection, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';


const CreatePostView = ({ editingPost, onCancel, onSaved, user, isAdmin }) => {
const isEditing = !!editingPost;
const [form, setForm] = useState({ title: '', content: '', category: '' });


useEffect(() => {
if (isEditing) setForm({ title: editingPost.title || '', content: editingPost.content || '', category: editingPost.category || '' });
}, [editingPost]);


const handleSubmit = async (e) => {
e.preventDefault();
if (!form.title.trim() || !form.content.trim() || !form.category.trim()) return;


try {
if (isEditing) {
const postRef = doc(db, 'posts', editingPost.id);
await setDoc(postRef, {
title: form.title.trim(),
content: form.content.trim(),
category: form.category.trim(),
updatedAt: serverTimestamp(),
}, { merge: true });
} else {
await addDoc(collection(db, 'posts'), {
title: form.title.trim(),
content: form.content.trim(),
category: form.category.trim(),
authorUid: user.uid,
authorName: isAdmin ? 'Admin' : `User-${user.uid.slice(0,6)}`,
createdAt: serverTimestamp(),
approved: isAdmin, // auto approve admin posts
});
}
onSaved();
} catch (err) {
console.error('Save post error', err);
}
};
return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto">
    <h2 className="text-3xl font-bold text-gray-900 mb-6">{isEditing ? 'Edit Post' : 'Create New Post'}</h2>
    <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 space-y-6">
    <div>
    <label className="block text-gray-700 font-medium mb-2">Title</label>
    <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full p-3 border border-gray-300 rounded-lg" required />
    </div>
    <div>
    <label className="block text-gray-700 font-medium mb-2">Category</label>
    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full p-3 border border-gray-300 rounded-lg" required>
    <option value="" disabled>Select a category</option>
    <option>Computer Science</option>
    <option>Literature</option>
    <option>Events</option>
    <option>Research</option>
    <option>Creative Writing</option>
    <option>General</option>
    {isAdmin && <option>Announcements</option>}
    </select>
    </div>
    <div>
    <label className="block text-gray-700 font-medium mb-2">Content</label>
    <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={10} className="w-full p-3 border border-gray-300 rounded-lg" required />
    </div>
    <div className="flex justify-end space-x-4">
    <button type="button" onClick={onCancel} className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg">Cancel</button>
    <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg">{isEditing ? 'Save Changes' : 'Publish Post'}</button>
    </div>
    </form>
    </div>
    );
    };
    
    
    export default CreatePostView;