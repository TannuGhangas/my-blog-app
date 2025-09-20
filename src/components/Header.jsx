import React from 'react';


const Header = ({ userUid, onNav }) => {
return (
<div className="bg-white shadow-md">
<div className="container mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center">
<div className="flex items-center space-x-4 mb-4 md:mb-0">
<h1 className="text-2xl md:text-3xl font-extrabold text-blue-600 cursor-pointer" onClick={() => onNav('home')}>Liceria & Co.</h1>
<span className="hidden md:block text-gray-500">University Blogging Platform</span>
</div>
<div className="flex items-center space-x-6">
<nav className="flex space-x-4">
<button onClick={() => onNav('home')} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">Home</button>
<button onClick={() => onNav('create')} className="text-gray-600 hover:text-blue-600 font-medium transition-colors">Create</button>
</nav>
<div className="flex items-center text-sm text-gray-500">
<span className="hidden sm:inline">Signed in as:</span>
<span className="font-mono text-gray-700 ml-2">{userUid}</span>
</div>
</div>
</div>
</div>
);
};


export default Header;