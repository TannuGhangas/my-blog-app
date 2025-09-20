import React, { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { collection, query, onSnapshot, getDocs, deleteDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { ensureUserDoc, isAdminFromUserDoc } from './utils/firebaseHelpers';


import Header from './components/Header';
import ConfirmModal from './components/ConfirmModal';
import HomeView from './views/HomeView';
import PostView from './views/PostView';
import CreatePostView from './views/CreatePostView';
import AdminView from './views/AdminView';


const POSTS_COLLECTION = 'posts';


const App = () => {
const [user, setUser] = useState(null);
const [userDoc, setUserDoc] = useState(null);
const [loadingAuth, setLoadingAuth] = useState(true);
const [view, setView] = useState('home');
const [posts, setPosts] = useState([]);
const [categories, setCategories] = useState(['All']);
const [selectedCategory, setSelectedCategory] = useState('All');
const [selectedPost, setSelectedPost] = useState(null);
const [editingPost, setEditingPost] = useState(null);


// Confirmation modal state
const [confirmOpen, setConfirmOpen] = useState(false);
const [confirmTarget, setConfirmTarget] = useState(null);


// Auth listener
useEffect(() => {
const unsub = onAuthStateChanged(auth, async (currentUser) => {
if (!currentUser) {
try {
await signInAnonymously(auth);
return; // onAuthStateChanged will be called again with the signed-in user
} catch (err) {
console.error('Sign-in error', err);
}
}
setUser(currentUser);
// ensure user doc
try {
const ud = await ensureUserDoc(currentUser);
setUserDoc(ud);
} catch (err) {
console.error('ensureUserDoc err', err);
}
setLoadingAuth(false);
});
return () => unsub();
}, []);


// Posts listener
useEffect(() => {
const q = query(collection(db, POSTS_COLLECTION));
const unsub = onSnapshot(q, (snap) => {
const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() }));
// normalize createdAt to allow safe sorting
fetched.forEach(p => { if (p.createdAt && typeof p.createdAt.toMillis === 'function') p._createdAtMillis = p.createdAt.toMillis(); else p._createdAtMillis = 0; });
// build categories
const unique = ['All', ...Array.from(new Set(fetched.map(p => p.category).filter(Boolean)))];
setCategories(unique);
// sort by createdAt desc
fetched.sort((a, b) => (b._createdAtMillis || 0) - (a._createdAtMillis || 0));
setPosts(fetched);
}, (err) => console.error('posts snapshot err', err));


return () => unsub();
}, []);


const isAdmin = isAdminFromUserDoc(userDoc);


// Helpers for delete with comments cleanup
const handleDeletePost = async (post) => {
if (!post?.id) return;
try {
// Delete comments subcollection docs first
const commentsSnap = await getDocs(collection(db, `${POSTS_COLLECTION}/${post.id}/comments`));
const promises = commentsSnap.docs.map(d => deleteDoc(d.ref));
await Promise.all(promises);
// delete post
await deleteDoc(docRef(posts, post.id));
} catch (err) {
// fallback: delete post only (if comments deletion isn't necessary/possible)
console.error('Delete post error', err);
} finally {
setConfirmOpen(false);
setConfirmTarget(null);
}
};
// small helper to get a doc ref (avoids importing doc widely in this file)
const onCreate = () => { setEditingPost(null); setView('create'); };
const onRead = (post) => { setSelectedPost(post); setView('post'); };
const onEdit = (post) => { setEditingPost(post); setView('create'); };
const onDeleteRequest = (post) => { setConfirmOpen(true); setConfirmTarget(post); };


const confirmDelete = async () => {
if (!confirmTarget) return;
await handleDeletePost(confirmTarget);
};


const handleSaved = () => { setEditingPost(null); setView('home'); };


// compute filtered posts for HomeView
const filteredPosts = useCallback(() => {
const list = posts.slice();
if (selectedCategory === 'All') return list;
return list.filter(p => p.category === selectedCategory);
}, [posts, selectedCategory]);


if (loadingAuth) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;


return (
<div className="min-h-screen bg-gray-100 font-sans text-gray-900">
<Header userUid={user?.uid} onNav={setView} />


<ConfirmModal open={confirmOpen} title="Confirm Deletion" message="Are you sure you want to delete this post? This action cannot be undone." onCancel={() => setConfirmOpen(false)} onConfirm={confirmDelete} />


{view === 'home' && (
<HomeView posts={filteredPosts()} categories={categories} selectedCategory={selectedCategory} setSelectedCategory={setSelectedCategory} onCreate={onCreate} onRead={onRead} onEdit={onEdit} onDelete={() => onDeleteRequest()} userUid={user?.uid} isAdmin={isAdmin} />
)}


{view === 'post' && selectedPost && (
<PostView post={selectedPost} onBack={() => { setSelectedPost(null); setView('home'); }} user={user} isAdmin={isAdmin} />
)}


{view === 'create' && (
<CreatePostView editingPost={editingPost} onCancel={() => { setEditingPost(null); setView('home'); }} onSaved={handleSaved} user={user} isAdmin={isAdmin} />
)}


{view === 'admin' && isAdmin && (
<AdminView posts={posts} onDelete={onDeleteRequest} onApprove={() => {}} />
)}
</div>
);
};


export default App;