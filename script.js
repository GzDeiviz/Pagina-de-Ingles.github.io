document.addEventListener('DOMContentLoaded', () => {
    // Mobile Menu Logic
    const menuCheckbox = document.getElementById('check');
    const navLinks = document.querySelectorAll('.header--index a');

    // Close menu when a link is clicked (Custom scroll handles navigation)
    // We only need to uncheck if custom scroll doesn't handle it, but custom scroll will logic handles it

    // --- Improved Active Section Highlighting ---
    const sections = document.querySelectorAll('section, main');
    const navItems = document.querySelectorAll('.header--index a');

    // IntersectionObserver with better margins for sticky header
    // rootMargin explanation:
    // Top -20%: Don't highlight until it's a bit into the viewport
    // Bottom -70%: Don't highlight if it's just peeking at the bottom
    const observerOptions = {
        root: null,
        rootMargin: '-20% 0px -70% 0px',
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const currentId = entry.target.getAttribute('id');
                // Remove active class from all
                navItems.forEach(item => {
                    item.classList.remove('active');
                    if (item.getAttribute('href') === `#${currentId}`) {
                        item.classList.add('active');
                    }
                });
            }
        });
    }, observerOptions);

    sections.forEach(section => {
        observer.observe(section);
    });

    // --- Custom Smooth Scroll (Soft Animation) ---
    navItems.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetSection = document.querySelector(targetId);

            if (targetSection) {
                // Determine duration based on distance
                const startPosition = window.pageYOffset;
                const headerOffset = 100; // Account for sticky header
                const targetPosition = targetSection.getBoundingClientRect().top + startPosition - headerOffset;
                const distance = targetPosition - startPosition;

                let duration = 800; // base duration ms for softness
                // Cap duration for very long scrolls
                if (Math.abs(distance) > 2000) duration = 1200;

                let start = null;

                // Easing function: easeInOutCubic
                function ease(t, b, c, d) {
                    t /= d / 2;
                    if (t < 1) return c / 2 * t * t * t + b;
                    t -= 2;
                    return c / 2 * (t * t * t + 2) + b;
                }

                function animation(currentTime) {
                    if (start === null) start = currentTime;
                    const timeElapsed = currentTime - start;
                    const run = ease(timeElapsed, startPosition, distance, duration);
                    window.scrollTo(0, run);
                    if (timeElapsed < duration) requestAnimationFrame(animation);
                }

                requestAnimationFrame(animation);

                // Close mobile menu if open
                if (menuCheckbox) menuCheckbox.checked = false;
            }
        });
    });



    // --- Podcast Audio Player Logic ---
    const audio = document.getElementById('podcast-audio');
    const playBtn = document.querySelector('.play_button_large');
    const playIcon = playBtn ? playBtn.querySelector('i') : null;
    const progressBar = document.querySelector('.progress_bar');
    const progressFill = document.querySelector('.progress_fill');
    const timeStamps = document.querySelectorAll('.time_stamps span');

    // Additional Controls
    const controlIcons = document.querySelectorAll('.control_buttons > i');
    const rewindBtn = Array.from(controlIcons).find(el => el.textContent.trim() === 'fast_rewind');
    const prevBtn = Array.from(controlIcons).find(el => el.textContent.trim() === 'skip_previous');
    const nextBtn = Array.from(controlIcons).find(el => el.textContent.trim() === 'skip_next');
    const volumeBtn = Array.from(controlIcons).find(el => el.textContent.trim() === 'volume_up');

    // Player Info Elements
    const playerTitle = document.querySelector('.player_card__active h3');
    const episodeItems = document.querySelectorAll('.episode_item');

    let isDragging = false;

    if (audio && playBtn) {
        // Toggle Play/Pause
        function togglePlay() {
            if (audio.paused) {
                audio.play();
                playIcon.textContent = 'pause';
            } else {
                audio.pause();
                playIcon.textContent = 'play_arrow';
            }
        }
        playBtn.addEventListener('click', togglePlay);

        // Update Progress Bar & Time
        audio.addEventListener('timeupdate', () => {
            if (!isDragging) {
                const percent = (audio.currentTime / audio.duration) * 100;
                progressFill.style.width = `${percent}%`;
                updateTimeDisplay(audio.currentTime, timeStamps[0]);
            }

            // Update Duration (once metadata loaded)
            if (!isNaN(audio.duration) && (timeStamps[1].textContent === '15:32' || timeStamps[1].textContent === '0:00')) {
                updateTimeDisplay(audio.duration, timeStamps[1]);
            }
        });

        function updateTimeDisplay(time, element) {
            const minutes = Math.floor(time / 60);
            const seconds = Math.floor(time % 60);
            element.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
        }

        // --- Draggable Timeline Logic ---
        progressBar.addEventListener('mousedown', (e) => {
            isDragging = true;
            updateDrag(e);
            document.addEventListener('mousemove', updateDrag);
            document.addEventListener('mouseup', endDrag);
        });

        function updateDrag(e) {
            const rect = progressBar.getBoundingClientRect();
            let x = e.clientX - rect.left;
            let width = rect.width;

            // UI Update limits
            if (x < 0) x = 0;
            if (x > width) x = width;

            const percent = (x / width) * 100;
            progressFill.style.width = `${percent}%`;

            // Update time display dynamically while dragging
            if (!isNaN(audio.duration)) {
                const dragTime = (x / width) * audio.duration;
                updateTimeDisplay(dragTime, timeStamps[0]);
            }
        }

        function endDrag(e) {
            if (!isDragging) return;
            isDragging = false;
            document.removeEventListener('mousemove', updateDrag);
            document.removeEventListener('mouseup', endDrag);

            // Final seek
            const rect = progressBar.getBoundingClientRect();
            let x = e.clientX - rect.left;
            let width = rect.width;
            // Clamp
            if (x < 0) x = 0;
            if (x > width) x = width;

            if (!isNaN(audio.duration)) {
                audio.currentTime = (x / width) * audio.duration;
            }
        }

        // Seek on simple Click (if not dragging)
        progressBar.addEventListener('click', (e) => {
            if (isDragging) return; // Handled by mouseup
            const rect = progressBar.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const width = rect.width;
            if (!isNaN(audio.duration)) {
                audio.currentTime = (clickX / width) * audio.duration;
            }
        });

        // --- Additional Control Buttons ---

        // Rewind 10s
        if (rewindBtn) {
            rewindBtn.addEventListener('click', () => {
                audio.currentTime = Math.max(0, audio.currentTime - 10);
            });
        }

        // Previous/Next (Restart for demo)
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                audio.currentTime = 0;
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                audio.currentTime = 0; // In a full app, this would load the next track
            });
        }

        // Volume Toggle
        if (volumeBtn) {
            volumeBtn.addEventListener('click', () => {
                audio.muted = !audio.muted;
                volumeBtn.textContent = audio.muted ? 'volume_off' : 'volume_up';
            });
        }

        // --- Episode Selection ---
        episodeItems.forEach(item => {
            item.addEventListener('click', () => {
                // UI Update
                episodeItems.forEach(el => el.classList.remove('active_episode'));
                item.classList.add('active_episode');

                // Get Info
                const title = item.querySelector('h4').textContent;
                const durationText = item.querySelector('.episode_time').innerText.replace('schedule', '').trim();

                // Update Player Card
                playerTitle.textContent = title;
                timeStamps[1].textContent = durationText; // Set static duration visual for generic items

                // Audio Reset (In real app, swap src here)
                // For demo, we just restart the same file to simulate "New Track"
                audio.currentTime = 0;
                if (audio.paused) {
                    togglePlay();
                } else {
                    audio.play(); // Ensure playing
                }
            });
        });

        // Reset icon on end
        audio.addEventListener('ended', () => {
            playIcon.textContent = 'play_arrow';
            progressFill.style.width = '0%';
            updateTimeDisplay(0, timeStamps[0]);
        });
    }
});
