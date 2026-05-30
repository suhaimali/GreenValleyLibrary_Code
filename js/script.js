// Format mapping: Converts raw arrays into structured JavaScript objects
const libraryDatabase = rawLibrary.map(b => ({
            id: b[0], title: b[1], author: b[2], genre: b[3],
            price: b[4] === 0 ? "Gift / Free" : b[4],
            manglish: b[6] || "",
            isFavorite: false, isShelved: false
        }));

        // Cache essential DOM elements to avoid repeatedly querying the document
        const bookListElement = document.getElementById('book-list');
        const searchInput = document.getElementById('searchInput');
        const seeAllBtn = document.getElementById('seeAllBtn');
        const noResultsMsg = document.getElementById('no-results');

        let currentDisplayedBooks = [];

        // Security utility: Sanitizes strings before DOM injection to prevent XSS attacks
        function escapeHTML(str) {
            if (typeof str !== 'string') str = String(str);
            return str.replace(/[&<>'"]/g, tag => {
                switch (tag) {
                    case '&': return '&amp;';
                    case '<': return '&lt;';
                    case '>': return '&gt;';
                    case "'": return '&#39;';
                    case '"': return '&quot;';
                    default: return tag;
                }
            });
        }

        // Render functions: Dynamically generates HTML for the list of books and updates the UI
        function renderBooks(booksToShow) {
            currentDisplayedBooks = booksToShow;
            bookListElement.innerHTML = '';
            if(booksToShow.length === 0) {
                noResultsMsg.classList.remove('hidden'); return;
            } else {
                noResultsMsg.classList.add('hidden');
            }

            booksToShow.forEach(book => {
                const favClass = book.isFavorite ? 'active' : '';
                const shelfClass = book.isShelved ? 'active' : '';

                const safeId = escapeHTML(book.id);
                const bookHTML = `
                    <div class="book-item" onclick="openBookDetails(${safeId})">
                        <div class="list-info">
                            <div class="list-title">${safeId}. ${escapeHTML(book.title)}</div>
                            <div class="list-meta">${escapeHTML(book.author)} • <span style="color:var(--primary)">${escapeHTML(book.genre)}</span></div>
                        </div>
                        <div class="list-actions">
                            <button class="icon-btn heart ${escapeHTML(favClass)}" onclick="toggleListIcon(event, ${safeId}, 'heart')">
                                <svg><use href="#icon-heart"></use></svg>
                            </button>
                            <button class="icon-btn shelf ${escapeHTML(shelfClass)}" onclick="toggleListIcon(event, ${safeId}, 'shelf')">
                                <svg><use href="#icon-shelf"></use></svg>
                            </button>
                        </div>
                    </div>
                `;
                bookListElement.insertAdjacentHTML('beforeend', bookHTML);
            });
        }

        // Icon Click Logic in List: Toggles Heart/Shelf status when clicking icons on the main list
        function toggleListIcon(event, bookId, type) {
            event.stopPropagation(); 
            const book = libraryDatabase.find(b => b.id === bookId);
            if(type === 'heart') book.isFavorite = !book.isFavorite;
            if(type === 'shelf') book.isShelved = !book.isShelved;
            
            renderBooks(currentDisplayedBooks);
        }

        // Icon Click Logic in Modal: Updates the Heart/Shelf status when interacting inside the Bottom Sheet
        let currentModalBookId = null;
        function toggleModalIcon(type) {
            const book = libraryDatabase.find(b => b.id === currentModalBookId);
            if(type === 'heart') {
                book.isFavorite = !book.isFavorite;
                document.getElementById('modal-heart').classList.toggle('active');
            }
            if(type === 'shelf') {
                book.isShelved = !book.isShelved;
                document.getElementById('modal-shelf').classList.toggle('active');
            }
            renderBooks(currentDisplayedBooks);
        }

        // Search logic: Listens for user input and filters the library by title, author, genre, or manglish
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase().trim();
            if(searchTerm === '') {
                currentDisplayedBooks = [];
                bookListElement.innerHTML = '';
                noResultsMsg.innerText = "Type above to search or look up database recommendations.";
                noResultsMsg.classList.remove('hidden');
                seeAllBtn.classList.remove('hidden');
                return;
            }
            seeAllBtn.classList.add('hidden');
            const filteredBooks = libraryDatabase.filter(book => 
                book.title.toLowerCase().includes(searchTerm) || 
                book.author.toLowerCase().includes(searchTerm) ||
                book.genre.toLowerCase().includes(searchTerm) ||
                book.manglish.toLowerCase().includes(searchTerm)
            );
            renderBooks(filteredBooks);
        });

        seeAllBtn.addEventListener('click', () => {
            renderBooks(libraryDatabase);
            seeAllBtn.classList.add('hidden'); searchInput.value = '';
        });

        // Display Modal
        function openBookDetails(bookId) {
            const book = libraryDatabase.find(b => b.id === bookId);
            if (!book) return;
            currentModalBookId = bookId;

            document.getElementById('m-title').innerText = book.title;
            document.getElementById('m-author').innerText = `By ${book.author}`;
            document.getElementById('m-genre').innerText = book.genre;
            document.getElementById('m-price').innerText = typeof book.price === 'number' ? `₹${book.price}` : book.price;

            // Set Icons state
            const heartBtn = document.getElementById('modal-heart');
            const shelfBtn = document.getElementById('modal-shelf');
            book.isFavorite ? heartBtn.classList.add('active') : heartBtn.classList.remove('active');
            book.isShelved ? shelfBtn.classList.add('active') : shelfBtn.classList.remove('active');

            // Set Blurb
            let summary = null;
            for (const [key, value] of Object.entries(googleSummaries)) {
                if (String(key) === String(book.id)) {
                    summary = value;
                    break;
                }
            }
            const blurbText = summary || `"${book.title}" is a highly valued asset in the Green Valley Library. Authored exquisitely by ${book.author}, it belongs to the ${book.genre} collection.`;
            document.getElementById('m-blurb').innerText = blurbText;

            // Load Related Books
            loadRelatedBooks(book);

            toggleModalDisplay(true);
        }

        // Related Books Engine - Text Mode
        function loadRelatedBooks(currentBook) {
            const relatedList = document.getElementById('related-list');
            document.getElementById('m-related-genre').innerText = currentBook.genre;
            relatedList.innerHTML = '';

            let matches = libraryDatabase.filter(b => b.genre === currentBook.genre && b.id !== currentBook.id);
            matches = matches.slice(0, 4); 

            if(matches.length === 0) {
                relatedList.innerHTML = `<span style="font-size:0.85rem; color:#94a3b8;">No other books found in this category.</span>`;
            } else {
                matches.forEach(b => {
                    const card = document.createElement('div');
                    card.className = 'related-book-text-card';
                    card.onclick = () => openBookDetails(b.id);
                    
                    const titleDiv = document.createElement('div');
                    titleDiv.className = 'related-book-title';
                    titleDiv.textContent = b.title;
                    
                    const authorDiv = document.createElement('div');
                    authorDiv.className = 'related-book-author';
                    authorDiv.textContent = b.author;
                    
                    card.appendChild(titleDiv);
                    card.appendChild(authorDiv);
                    
                    relatedList.appendChild(card);
                });
            }
        }

        function toggleModalDisplay(shouldShow) {
            const overlay = document.getElementById('detailModal');
            shouldShow ? overlay.classList.add('active') : overlay.classList.remove('active');
        }
        function closeModal(event) { toggleModalDisplay(false); }

        // --- NEW READER HUB LOGIC ---

        // Bottom Navigation Logic
        const navLibrary = document.getElementById('nav-library');
        const navReader = document.getElementById('nav-reader');
        const viewLibrary = document.getElementById('view-library');
        const viewReaderHub = document.getElementById('view-reader-hub');
        const headerTitle = document.getElementById('header-title');

        navLibrary.addEventListener('click', () => {
            navLibrary.classList.add('active');
            navReader.classList.remove('active');
            viewLibrary.classList.remove('hidden');
            viewReaderHub.classList.add('hidden');
            headerTitle.innerText = "Green Valley Library";
        });

        navReader.addEventListener('click', () => {
            navReader.classList.add('active');
            navLibrary.classList.remove('active');
            viewReaderHub.classList.remove('hidden');
            viewLibrary.classList.add('hidden');
            headerTitle.innerText = "Reader Hub";
        });

        // Reader Hub Data and Logic
        let currentUser = null;
        let myReads = []; // array of book IDs

        // Populate Dropdown
        const bookDropdown = document.getElementById('book-dropdown');
        libraryDatabase.forEach(book => {
            const option = document.createElement('option');
            option.value = book.id;
            option.textContent = `${book.id}. ${book.title}`;
            bookDropdown.appendChild(option);
        });

        // Mock Leaderboard Data
        const leaderboardData = [
            { name: "Suhail", readCount: 142, books: [2, 13, 25, 4] },
            { name: "Ali", readCount: 89, books: [1, 2, 3] },
            { name: "Admin", readCount: 54, books: [10, 11, 12, 13] },
            { name: "Guest User", readCount: 12, books: [50, 51] }
        ];

        function renderLeaderboard() {
            const container = document.getElementById('leaderboard-container');
            container.innerHTML = '';
            
            // Sort leaderboard including current user if logged in
            let allReaders = [...leaderboardData];
            if (currentUser) {
                allReaders.push({ name: currentUser, readCount: myReads.length, books: [...myReads], isMe: true });
            }
            allReaders.sort((a, b) => b.readCount - a.readCount);

            allReaders.forEach((reader, index) => {
                const rankClass = index < 3 ? `rank-${index + 1}` : '';
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                if(reader.isMe) item.style.backgroundColor = "#f0fdf4";
                
                const rankDiv = document.createElement('div');
                rankDiv.className = rankClass ? `rank ${rankClass}` : 'rank';
                rankDiv.textContent = index + 1;
                
                const infoDiv = document.createElement('div');
                infoDiv.className = 'reader-info';
                
                const nameDiv = document.createElement('div');
                nameDiv.className = 'reader-name';
                nameDiv.textContent = reader.name + (reader.isMe ? ' (You)' : '');
                
                const labelDiv = document.createElement('div');
                labelDiv.className = 'read-count-label';
                labelDiv.textContent = 'Books Read';
                
                infoDiv.appendChild(nameDiv);
                infoDiv.appendChild(labelDiv);
                
                const countDiv = document.createElement('div');
                countDiv.className = 'read-count';
                countDiv.textContent = reader.readCount;
                
                item.appendChild(rankDiv);
                item.appendChild(infoDiv);
                item.appendChild(countDiv);
                
                item.onclick = () => openUserProfile(reader);
                container.appendChild(item);
            });
        }

        // Initial render
        renderLeaderboard();

        // Login Logic
        const loginBtn = document.getElementById('loginBtn');
        const loginSection = document.getElementById('login-section');
        const dashboardSection = document.getElementById('dashboard-section');
        const displayUser = document.getElementById('display-user');
        const usernameInput = document.getElementById('username');

        loginBtn.addEventListener('click', () => {
            const username = usernameInput.value.trim();
            if(username) {
                currentUser = username;
                displayUser.innerText = currentUser;
                loginSection.classList.add('hidden');
                dashboardSection.classList.remove('hidden');
                renderLeaderboard();
            }
        });

        // Add Read Book Logic
        const addReadBtn = document.getElementById('addReadBtn');
        const myReadsUl = document.getElementById('my-reads-ul');
        const myReadCount = document.getElementById('my-read-count');

        addReadBtn.addEventListener('click', () => {
            const selectedId = parseInt(bookDropdown.value);
            if(!selectedId) return;
            
            if(myReads.includes(selectedId)) {
                alert("Book already in your list!");
                return;
            }

            myReads.push(selectedId);
            myReadCount.innerText = myReads.length;
            
            const book = libraryDatabase.find(b => b.id === selectedId);
            const li = document.createElement('li');
            li.textContent = `${book.title} - ${book.author}`;
            myReadsUl.appendChild(li);
            
            renderLeaderboard();
        });

        // User Profile Modal
        function openUserProfile(reader) {
            document.getElementById('u-name').innerText = reader.name;
            document.getElementById('u-count').innerText = reader.readCount;
            
            const uBooksList = document.getElementById('u-books-list');
            uBooksList.innerHTML = '';
            
            if(reader.books.length === 0) {
                uBooksList.innerHTML = '<li style="color:#94a3b8; font-style:italic;">No books read yet.</li>';
            } else {
                reader.books.slice(0, 10).forEach(bookId => {
                    const book = libraryDatabase.find(b => b.id === bookId);
                    if(book) {
                        const li = document.createElement('li');
                        li.textContent = book.title;
                        uBooksList.appendChild(li);
                    }
                });
                if(reader.books.length > 10) {
                    const li = document.createElement('li');
                    li.textContent = `...and ${reader.books.length - 10} more.`;
                    uBooksList.appendChild(li);
                }
            }
            
            toggleUserModalDisplay(true);
        }

        function toggleUserModalDisplay(shouldShow) {
            const overlay = document.getElementById('userModal');
            shouldShow ? overlay.classList.add('active') : overlay.classList.remove('active');
        }
        function closeUserModal(event) { toggleUserModalDisplay(false); }