// ===== PROFESSIONAL GALLERY COMPONENT =====
class ImageGallery {
  constructor(config) {
    // Configuration with defaults
    this.config = {
      galleryId: 'gallery',
      dotsId: 'dots',
      prevBtnId: 'scrollLeft',
      nextBtnId: 'scrollRight',
      mobileWidth: 260,
      desktopWidth: 320,
      breakpoint: 768,
      transitionDuration: 300,
      resizeDebounce: 100,
      ...config
    };

    // DOM elements
    this.gallery = document.getElementById(this.config.galleryId);
    this.dotsContainer = document.getElementById(this.config.dotsId);
    this.prevBtn = document.getElementById(this.config.prevBtnId);
    this.nextBtn = document.getElementById(this.config.nextBtnId);

    // State
    this.currentIndex = 0;
    this.images = []; // Will be set via setImages()
    this.dots = [];
    
    // Drag/swipe state
    this.isDragging = false;
    this.startX = 0;
    this.currentTranslate = 0;
    this.prevTranslate = 0;
    this.animationId = null;
    this.resizeTimeout = null;

    // Bind methods
    this.handleResize = this.handleResize.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePrevClick = this.handlePrevClick.bind(this);
    this.handleNextClick = this.handleNextClick.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    
    // Initialize
    this.init();
  }

  // ===== PUBLIC API =====
  
  setImages(imageUrls) {
    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      console.warn('ImageGallery: No images provided or invalid array');
      return;
    }
    
    this.images = imageUrls;
    this.buildGallery();
    this.scrollToImage(0);
  }

  next() {
    if (this.currentIndex < this.images.length - 1) {
      this.scrollToImage(this.currentIndex + 1);
    } else {
      this.shakeCurrentImage();
    }
  }

  prev() {
    if (this.currentIndex > 0) {
      this.scrollToImage(this.currentIndex - 1);
    } else {
      this.shakeCurrentImage();
    }
  }

  goTo(index) {
    this.scrollToImage(index);
  }

  // ===== INITIALIZATION =====
  
  init() {
    if (!this.gallery) {
      console.error(`ImageGallery: Element #${this.config.galleryId} not found`);
      return;
    }

    this.setupEventListeners();
    
    // Initialize with existing images if any
    if (this.images.length > 0) {
      this.buildGallery();
      this.scrollToImage(0);
    }
  }

  setupEventListeners() {
    // Button events
    this.prevBtn?.addEventListener('click', this.handlePrevClick);
    this.nextBtn?.addEventListener('click', this.handleNextClick);
    
    // Keyboard navigation
    document.addEventListener('keydown', this.handleKeyDown);
    
    // Window resize
    window.addEventListener('resize', this.handleResize);
    
    // Touch/mouse events
    const events = {
      mouse: ['mousedown', 'mousemove', 'mouseup', 'mouseleave'],
      touch: ['touchstart', 'touchmove', 'touchend']
    };
    
    events.mouse.forEach(eventName => {
      this.gallery.addEventListener(eventName, this[`handle${eventName.charAt(0).toUpperCase() + eventName.slice(1)}`]);
    });
    
    events.touch.forEach(eventName => {
      this.gallery.addEventListener(eventName, this[`handle${eventName.charAt(0).toUpperCase() + eventName.slice(1)}`], { passive: true });
    });
  }

  // ===== CORE FUNCTIONALITY =====
  
  getImageWidth() {
    return window.innerWidth >= this.config.breakpoint 
      ? this.config.desktopWidth 
      : this.config.mobileWidth;
  }

  scrollToImage(index) {
    // Clamp index to valid range
    const clampedIndex = Math.max(0, Math.min(index, this.images.length - 1));
    
    // Only proceed if index changed
    if (clampedIndex === this.currentIndex) return;
    
    this.currentIndex = clampedIndex;
    const imageWidth = this.getImageWidth();
    
    // Apply transform with transition
    this.gallery.style.transition = `transform ${this.config.transitionDuration}ms ease`;
    this.gallery.style.transform = `translateX(${-imageWidth * this.currentIndex}px)`;
    
    // Update UI
    this.updateDots();
    this.updateArrows();
    
    // Update drag state
    this.prevTranslate = -this.currentIndex * imageWidth;
    this.currentTranslate = this.prevTranslate;
  }

  shakeCurrentImage() {
    const currentImage = this.gallery.children[this.currentIndex];
    if (!currentImage) return;
    
    // Remove and re-add class to restart animation
    currentImage.classList.remove('shake');
    void currentImage.offsetWidth; // Force reflow
    currentImage.classList.add('shake');
    
    // Clean up after animation
    setTimeout(() => {
      currentImage.classList.remove('shake');
    }, 500);
  }

  updateDots() {
    this.dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === this.currentIndex);
    });
  }

  updateArrows() {
    if (!this.prevBtn || !this.nextBtn) return;
    
    // Previous button state
    if (this.currentIndex === 0) {
      this.prevBtn.classList.add('at-boundary');
      this.prevBtn.style.opacity = '0.5';
      this.prevBtn.style.cursor = 'not-allowed';
    } else {
      this.prevBtn.classList.remove('at-boundary');
      this.prevBtn.style.opacity = '1';
      this.prevBtn.style.cursor = 'pointer';
    }
    
    // Next button state
    if (this.currentIndex === this.images.length - 1) {
      this.nextBtn.classList.add('at-boundary');
      this.nextBtn.style.opacity = '0.5';
      this.nextBtn.style.cursor = 'not-allowed';
    } else {
      this.nextBtn.classList.remove('at-boundary');
      this.nextBtn.style.opacity = '1';
      this.nextBtn.style.cursor = 'pointer';
    }
  }

  // ===== GALLERY BUILDING =====
  
  buildGallery() {
    // Clear existing content
    this.gallery.innerHTML = '';
    this.dotsContainer.innerHTML = '';
    this.dots = [];
    
    // Create images and dots
    this.images.forEach((src, index) => {
      this.createImageElement(src, index);
      this.createDotElement(index);
    });
  }

  createImageElement(src, index) {
    const img = document.createElement('img');
    
    // Set attributes
    img.src = src;
    img.alt = `Gallery Image ${index + 1}`;
    img.loading = 'lazy'; // Better performance
    img.decoding = 'async';
    
    // Styling
    img.style.borderRadius = '10px';
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.objectFit = 'cover';
    img.style.flexShrink = '0';
    
    // Accessibility and interaction
    img.setAttribute('draggable', 'false');
    img.setAttribute('role', 'img');
    
    // Error handling
    img.onerror = () => {
      console.error(`Failed to load image: ${src}`);
      img.alt = 'Image failed to load';
      img.style.backgroundColor = '#f0f0f0';
      img.style.padding = '20px';
    };
    
    this.gallery.appendChild(img);
  }

  createDotElement(index) {
    const dot = document.createElement('button'); // Better for accessibility
    dot.type = 'button';
    dot.className = 'dot';
    dot.setAttribute('aria-label', `Go to image ${index + 1}`);
    
    if (index === 0) {
      dot.classList.add('active');
      dot.setAttribute('aria-current', 'true');
    }
    
    dot.addEventListener('click', () => this.scrollToImage(index));
    this.dotsContainer.appendChild(dot);
    this.dots.push(dot);
  }

  // ===== EVENT HANDLERS =====
  
  handleResize() {
    clearTimeout(this.resizeTimeout);
    this.resizeTimeout = setTimeout(() => {
      this.scrollToImage(this.currentIndex);
    }, this.config.resizeDebounce);
  }

  handleKeyDown(event) {
    // Don't interfere with form inputs
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
      return;
    }
    
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        this.prev();
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.next();
        break;
      case 'Home':
        event.preventDefault();
        this.scrollToImage(0);
        break;
      case 'End':
        event.preventDefault();
        this.scrollToImage(this.images.length - 1);
        break;
    }
  }

  handlePrevClick(event) {
    event.preventDefault();
    this.prev();
  }

  handleNextClick(event) {
    event.preventDefault();
    this.next();
  }

  handlePointerDown(event) {
    this.isDragging = true;
    this.startX = this.getPointerX(event);
    this.gallery.style.transition = 'none';
    this.startAnimation();
  }

  handlePointerMove(event) {
    if (!this.isDragging) return;
    
    const currentX = this.getPointerX(event);
    const deltaX = currentX - this.startX;
    this.currentTranslate = this.prevTranslate + deltaX;
  }

  handlePointerUp() {
    this.isDragging = false;
    this.cancelAnimation();
    this.gallery.style.transition = `transform ${this.config.transitionDuration}ms ease`;
    
    // Calculate snapped position
    const imageWidth = this.getImageWidth();
    let newIndex = Math.round(-this.currentTranslate / imageWidth);
    newIndex = Math.max(0, Math.min(newIndex, this.images.length - 1));
    
    this.scrollToImage(newIndex);
  }

  handleMouseleave() {
    if (this.isDragging) {
      this.handlePointerUp();
    }
  }

  // ===== HELPER METHODS =====
  
  getPointerX(event) {
    return event.type.includes('touch') 
      ? event.touches[0].clientX 
      : event.clientX;
  }

  startAnimation() {
    const animate = () => {
      this.gallery.style.transform = `translateX(${this.currentTranslate}px)`;
      if (this.isDragging) {
        this.animationId = requestAnimationFrame(animate);
      }
    };
    this.animationId = requestAnimationFrame(animate);
  }

  cancelAnimation() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  // ===== CLEANUP =====
  
  destroy() {
    // Remove event listeners
    this.prevBtn?.removeEventListener('click', this.handlePrevClick);
    this.nextBtn?.removeEventListener('click', this.handleNextClick);
    document.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('resize', this.handleResize);
    
    // Clear timeouts
    clearTimeout(this.resizeTimeout);
    
    // Cancel animation
    this.cancelAnimation();
  }
}

// ===== DARK/LIGHT MODE HANDLER =====
class ThemeSwitcher {
  constructor(selectId = 'modeSelect') {
    this.select = document.getElementById(selectId);
    this.body = document.body;
    
    if (this.select) {
      this.init();
    }
  }
  
  init() {
    this.applyTheme();
    this.select.addEventListener('change', () => this.applyTheme());
    this.select.addEventListener('change', () => this.select.blur());
  }
  
  applyTheme() {
    if (this.select.value === 'dark') {
      this.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      this.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }
  
  destroy() {
    this.select?.removeEventListener('change', this.applyTheme);
  }
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
  // Initialize theme switcher
  const themeSwitcher = new ThemeSwitcher('modeSelect');
  
  // Initialize gallery
  const gallery = new ImageGallery({
    galleryId: 'gallery',
    dotsId: 'dots',
    prevBtnId: 'scrollLeft',
    nextBtnId: 'scrollRight',
    mobileWidth: 260,
    desktopWidth: 320,
    breakpoint: 768
  });
  
  // Set gallery images
  gallery.setImages([
    "https://res.cloudinary.com/docff4jas/image/upload/v1767334162/pie1_gz8a25.jpg",
    "https://res.cloudinary.com/docff4jas/image/upload/v1767334178/Herrera_Rubas_tjrp65.jpg",
    "https://res.cloudinary.com/docff4jas/image/upload/v1767334162/pie3_brhp8p.jpg",
    "https://res.cloudinary.com/docff4jas/image/upload/v1767334163/pie4_vr67wo.jpg",
    "https://res.cloudinary.com/docff4jas/image/upload/v1767334163/pie5_ejjjrn.jpg"
  ]);
  
  // Make gallery accessible globally for debugging (optional)
  window.imageGallery = gallery;
  window.themeSwitcher = themeSwitcher;
  
  // Cleanup on page unload (optional)
  window.addEventListener('beforeunload', () => {
    gallery.destroy();
    themeSwitcher.destroy();
  });
});