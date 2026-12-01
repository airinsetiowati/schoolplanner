(function() {
      // Synchronize App Shell Sidebar to highlight Data Guru
      const navLinks = document.querySelectorAll('aside nav a');
      navLinks.forEach(link => {
        if (link.getAttribute('data-path') === 'data-guru') {
          link.className = 'flex items-center gap-space-sm px-space-sm py-2 rounded-lg font-label-lg text-label-lg bg-primary-container text-on-primary shadow-sm transition-all';
        } else {
          link.className = 'flex items-center gap-space-sm px-space-sm py-2 rounded-lg font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all';
        }
      });
    })();