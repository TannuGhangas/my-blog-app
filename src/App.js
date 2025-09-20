import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, addDoc, setDoc, deleteDoc, onSnapshot, collection, query, where, serverTimestamp, getDocs } from 'firebase/firestore';

// IMPORTANT: Replace this with your own Firebase project's configuration.
// Go to Firebase Console > Project Settings > General > "Your apps" section.
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Use a unique, stable ID for the admin user for demo purposes.
// In a real application, this would be managed securely on the backend.
const ADMIN_UID_PREFIX = 'admin-user-for-demo';

// A simple utility to check if the current user is the admin
const isAdmin = (user) => {
  // In a real app, you would check against a list of UIDs or a custom claim.
  return user?.uid.startsWith(ADMIN_UID_PREFIX);
};

// Main App Component
const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('home');
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [editPost, setEditPost] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState(null);
  const [confirmationId, setConfirmationId] = useState(null);

  // Firestore path constants
  // In a real app, you would use a more stable path. For this demo, we'll use a fixed path.
  const POSTS_COLLECTION_PATH = 'blog/data/posts';
  const NOTICE_CATEGORY = 'Announcements';

  // State for new post form
  const [newPost, setNewPost] = useState({
    title: '',
    content: '',
    category: '',
    approved: false,
    authorUid: '',
    authorName: '',
    createdAt: null,
  });

  // State for new comment form
  const [newComment, setNewComment] = useState('');

  // Authentication and Data Fetching
  useEffect(() => {
    // Auth Listener
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        // Sign in anonymously if no user is found
        try {
          await signInAnonymously(auth);
        } catch (error) {
          console.error("Firebase auth error:", error);
        }
      }
      setLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Firestore Listeners
  useEffect(() => {
    if (!user || loading) return;

    // Listen for posts
    const postsQuery = query(collection(db, POSTS_COLLECTION_PATH));
    const unsubscribePosts = onSnapshot(postsQuery, (snapshot) => {
      const fetchedPosts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPosts(fetchedPosts);

      // Extract unique categories
      const uniqueCategories = ['All', ...new Set(fetchedPosts.map(post => post.category))].sort();
      setCategories(uniqueCategories);
    });

    return () => unsubscribePosts();
  }, [user, loading]);

  const handlePostCreate = async (e) => {
    e.preventDefault();
    if (!newPost.title || !newPost.content || !newPost.category) return;
    try {
      await addDoc(collection(db, POSTS_COLLECTION_PATH), {
        ...newPost,
        authorUid: user.uid,
        authorName: isAdmin(user) ? 'Admin' : `User-${user.uid.slice(0, 6)}`,
        createdAt: serverTimestamp(),
        approved: isAdmin(user), // Admin posts are approved by default
      });
      setNewPost({ title: '', content: '', category: '', approved: false, authorUid: '', authorName: '', createdAt: null });
      setView('home');
    } catch (error) {
      console.error("Error creating post:", error);
    }
  };

  const handlePostEdit = async (e) => {
    e.preventDefault();
    if (!editPost.title || !editPost.content || !editPost.category) return;
    try {
      await setDoc(doc(db, POSTS_COLLECTION_PATH, editPost.id), {
        ...editPost,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setEditPost(null);
      setView('home');
    } catch (error) {
      console.error("Error editing post:", error);
    }
  };

  const handlePostDelete = async (id) => {
    try {
      // First delete all comments
      const commentsQuery = query(collection(db, `${POSTS_COLLECTION_PATH}/${id}/comments`));
      const commentsSnapshot = await getDocs(commentsQuery);
      const deletePromises = commentsSnapshot.docs.map(commentDoc => deleteDoc(commentDoc.ref));
      await Promise.all(deletePromises);

      // Then delete the post
      await deleteDoc(doc(db, POSTS_COLLECTION_PATH, id));
    } catch (error) {
      console.error("Error deleting post:", error);
    } finally {
      setShowConfirmation(false);
    }
  };

  const handleApprovePost = async (id) => {
    try {
      await setDoc(doc(db, POSTS_COLLECTION_PATH, id), { approved: true }, { merge: true });
    } catch (error) {
      console.error("Error approving post:", error);
    }
  };

  const handleCommentSubmit = async (postId) => {
    if (!newComment) return;
    try {
      await addDoc(collection(db, `${POSTS_COLLECTION_PATH}/${postId}/comments`), {
        text: newComment,
        authorUid: user.uid,
        authorName: isAdmin(user) ? 'Admin' : `User-${user.uid.slice(0, 6)}`,
        createdAt: serverTimestamp(),
      });
      setNewComment('');
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const getFilteredPosts = useCallback(() => {
    const sortedPosts = [...posts].sort((a, b) => b.createdAt?.toDate() - a.createdAt?.toDate());
    if (selectedCategory === 'All') {
      return sortedPosts;
    }
    return sortedPosts.filter(post => post.category === selectedCategory);
  }, [posts, selectedCategory]);

  const handleViewPost = (post) => {
    setSelectedPost(post);
    setView('post');
  };

  const ConfirmModal = () => {
    if (!showConfirmation) return null;
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50 transition-opacity duration-300">
        <div className="relative p-8 bg-white rounded-2xl shadow-2xl border border-gray-200 transform scale-95 transition-transform duration-300">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Confirm Deletion</h3>
          <p className="text-gray-700 mb-6">Are you sure you want to delete this post? This action cannot be undone.</p>
          <div className="flex justify-end space-x-4">
            <button
              onClick={() => setShowConfirmation(false)}
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (confirmationAction === 'deletePost') {
                  handlePostDelete(confirmationId);
                }
              }}
              className="px-6 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors shadow-md"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-xl text-gray-700">Loading...</div>
      </div>
    );
  }

  const PostCard = ({ post }) => (
    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 transform transition-transform hover:scale-[1.02] duration-300">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xl font-bold text-gray-800">{post.title}</h3>
        {post.approved === false && (
          <span className="text-sm font-semibold text-orange-600 bg-orange-100 px-3 py-1 rounded-full whitespace-nowrap">
            Pending Approval
          </span>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-2">
        By <span className="font-semibold text-gray-700">{post.authorName}</span> in <span className="font-semibold text-blue-600">{post.category}</span>
      </p>
      <p className="text-gray-700 line-clamp-3 mb-4">{post.content}</p>
      <div className="flex justify-between items-center mt-4">
        <button
          onClick={() => handleViewPost(post)}
          className="text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
        >
          Read More &rarr;
        </button>
        {(post.authorUid === user.uid || isAdmin(user)) && (
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setEditPost(post);
                setNewPost({ ...post, category: post.category || '' });
                setView('create');
              }}
              className="p-2 rounded-full bg-yellow-100 text-yellow-600 hover:bg-yellow-200 transition-colors"
              title="Edit"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
            </button>
            <button
              onClick={() => {
                setShowConfirmation(true);
                setConfirmationAction('deletePost');
                setConfirmationId(post.id);
              }}
              className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
              title="Delete"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const HomeView = () => {
    const approvedPosts = getFilteredPosts().filter(p => p.approved);
    const announcements = approvedPosts.filter(p => p.category === NOTICE_CATEGORY);
    const regularPosts = approvedPosts.filter(p => p.category !== NOTICE_CATEGORY);

    return (
      <div className="p-4 md:p-8">
        {/* Notice Board */}
        {announcements.length > 0 && (
          <div className="bg-gradient-to-r from-indigo-100 to-blue-100 border border-indigo-200 text-indigo-800 p-6 rounded-2xl shadow-lg mb-8">
            <h2 className="text-2xl font-extrabold mb-4 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 mr-3 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              Announcements
            </h2>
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
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full md:w-auto px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <button
              onClick={() => setView('create')}
              className="w-full md:w-auto bg-blue-600 text-white font-medium py-2 px-6 rounded-lg shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
              Create New Post
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {regularPosts.length > 0 ? (
            regularPosts.map(post => <PostCard key={post.id} post={post} />)
          ) : (
            <div className="col-span-full text-center text-gray-500 py-12">
              No posts found in this category. Be the first to post!
            </div>
          )}
        </div>
      </div>
    );
  };

  const PostView = () => {
    const [comments, setComments] = useState([]);
    const [commentInput, setCommentInput] = useState('');

    useEffect(() => {
      if (!selectedPost) return;
      const commentsQuery = query(collection(db, `${POSTS_COLLECTION_PATH}/${selectedPost.id}/comments`));
      const unsubscribeComments = onSnapshot(commentsQuery, (snapshot) => {
        const fetchedComments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => a.createdAt - b.createdAt);
        setComments(fetchedComments);
      });
      return () => unsubscribeComments();
    }, [selectedPost]);

    return (
      <div className="p-4 md:p-8 max-w-4xl mx-auto">
        <button
          onClick={() => { setView('home'); setSelectedPost(null); }}
          className="text-gray-600 hover:text-gray-800 font-medium mb-6 flex items-center transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          Back to all posts
        </button>
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{selectedPost.title}</h1>
          <p className="text-lg text-gray-600 mb-4">
            By <span className="font-semibold text-gray-800">{selectedPost.authorName}</span> in <span className="font-semibold text-blue-600">{selectedPost.category}</span>
          </p>
          <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed border-t border-b py-6 my-6">
            {selectedPost.content.split('\n').map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8">
            <h3 className="text-2xl font-bold mb-4">Comments</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleCommentSubmit(selectedPost.id); }}>
              <textarea
                className="w-full p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Write a comment..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                rows="4"
              ></textarea>
              <div className="flex justify-end mt-4">
                <button
                  type="submit"
                  className="bg-green-600 text-white font-medium py-2 px-6 rounded-lg shadow-md hover:bg-green-700 transition-colors"
                >
                  Submit Comment
                </button>
              </div>
            </form>
            <div className="mt-8 space-y-6">
              {comments.length > 0 ? (
                comments.map(comment => (
                  <div key={comment.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                    <p className="font-semibold text-gray-900 mb-1">{comment.authorName}</p>
                    <p className="text-gray-700">{comment.text}</p>
                  </div>
                ))
              ) : (
                <div className="text-gray-500 text-center">No comments yet. Be the first to reply!</div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const CreatePostView = () => {
    const isEditing = !!editPost;
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">{isEditing ? 'Edit Post' : 'Create New Post'}</h2>
        <form onSubmit={isEditing ? handlePostEdit : handlePostCreate} className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200 space-y-6">
          <div>
            <label htmlFor="title" className="block text-gray-700 font-medium mb-2">Title</label>
            <input
              id="title"
              type="text"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Title of your post"
              value={newPost.title}
              onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label htmlFor="category" className="block text-gray-700 font-medium mb-2">Category</label>
            <select
              id="category"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={newPost.category}
              onChange={(e) => setNewPost({ ...newPost, category: e.target.value })}
              required
            >
              <option value="" disabled>Select a category</option>
              <option>Computer Science</option>
              <option>Literature</option>
              <option>Events</option>
              <option>Research</option>
              <option>Creative Writing</option>
              <option>General</option>
              {isAdmin(user) && <option>{NOTICE_CATEGORY}</option>}
            </select>
          </div>
          <div>
            <label htmlFor="content" className="block text-gray-700 font-medium mb-2">Content</label>
            <textarea
              id="content"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Write your blog content here..."
              rows="10"
              value={newPost.content}
              onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
              required
            ></textarea>
          </div>
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => { setView('home'); setEditPost(null); setNewPost({ title: '', content: '', category: '' }); }}
              className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg shadow-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg shadow-lg hover:bg-blue-700 transition-colors"
            >
              {isEditing ? 'Save Changes' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const AdminView = () => {
    const pendingPosts = posts.filter(p => !p.approved).sort((a, b) => a.createdAt?.toDate() - b.createdAt?.toDate());
    const approvedPosts = posts.filter(p => p.approved).sort((a, b) => a.createdAt?.toDate() - b.createdAt?.toDate());

    return (
      <div className="p-4 md:p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-6">Admin Dashboard</h2>
        <div className="space-y-8">
          {/* Pending Posts Section */}
          <div>
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">Pending Posts ({pendingPosts.length})</h3>
            {pendingPosts.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl shadow-lg text-center text-gray-500">
                No new posts require approval.
              </div>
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
                    {pendingPosts.map(post => (
                      <tr key={post.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{post.title}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{post.authorName}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{post.category}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleApprovePost(post.id)}
                            className="bg-green-100 text-green-700 p-2 rounded-full hover:bg-green-200 mr-2 transition-colors"
                            title="Approve"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-8.8"/><path d="M22 4 12 14.01l-3-3"/></svg>
                          </button>
                          <button
                            onClick={() => {
                              setShowConfirmation(true);
                              setConfirmationAction('deletePost');
                              setConfirmationId(post.id);
                            }}
                            className="bg-red-100 text-red-700 p-2 rounded-full hover:bg-red-200 transition-colors"
                            title="Delete"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
                          </button>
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

  const MainContent = () => {
    switch (view) {
      case 'home':
        return <HomeView />;
      case 'create':
        return <CreatePostView />;
      case 'post':
        return <PostView />;
      case 'admin':
        return <AdminView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-gray-900">
      <style jsx="true">{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
        body { font-family: 'Inter', sans-serif; }
      `}</style>
      <script src="https://cdn.tailwindcss.com"></script>

      <ConfirmModal />
      <div className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-4 mb-4 md:mb-0">
            <h1 className="text-2xl md:text-3xl font-extrabold text-blue-600 cursor-pointer" onClick={() => setView('home')}>Liceria & Co.</h1>
            <span className="hidden md:block text-gray-500">University Blogging Platform</span>
          </div>
          <div className="flex items-center space-x-6">
            <nav className="flex space-x-4">
              <button onClick={() => setView('home')} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">Home</button>
              <button onClick={() => setView('create')} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">Create</button>
              {isAdmin(user) && (
                <button onClick={() => setView('admin')} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">Admin</button>
              )}
            </nav>
            <div className="flex items-center text-sm text-gray-500">
              <span className="hidden sm:inline">Signed in as:</span>
              <span className="font-mono text-gray-700 ml-2">{user?.uid}</span>
            </div>
          </div>
        </div>
      </div>

      <MainContent />
    </div>
  );
};

export default App;
