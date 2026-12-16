const recruitForm = document.querySelector('[data-recruit-form]');
if (recruitForm) {
  const submit = recruitForm.querySelector('button[type="submit"]');
  const status = recruitForm.querySelector('[data-recruit-status]');
  const endpoint = recruitForm.getAttribute('action');
  const email = recruitForm.elements.namedItem('email');
  const emailError = recruitForm.querySelector('#recruit-email-error');
  if (email && emailError) {
    const updateEmailError = () => {
      const message = email.validity.valueMissing
        ? '請填寫聯絡 Email。'
        : email.validity.valid ? '' : '請輸入有效的 Email，例如 name@example.com。';
      emailError.textContent = message;
      email.setAttribute('aria-invalid', String(Boolean(message)));
    };
    email.addEventListener('invalid', updateEmailError);
    email.addEventListener('blur', () => {
      if (email.value || emailError.textContent) updateEmailError();
    });
    email.addEventListener('input', () => {
      if (emailError.textContent) updateEmailError();
    });
    recruitForm.addEventListener('reset', () => {
      emailError.textContent = '';
      email.removeAttribute('aria-invalid');
    });
  }
  const availability = recruitForm.elements.namedItem('availability');
  const availabilityError = recruitForm.querySelector('#recruit-availability-error');
  if (availability && availabilityError) {
    const updateAvailabilityError = () => {
      const invalid = availability.validity.patternMismatch;
      availabilityError.textContent = invalid ? '同學這班還上嗎' : '';
      availability.setAttribute('aria-invalid', String(invalid));
    };
    availability.addEventListener('blur', updateAvailabilityError);
    availability.addEventListener('invalid', updateAvailabilityError);
    availability.addEventListener('input', () => {
      if (availabilityError.textContent) updateAvailabilityError();
    });
    recruitForm.addEventListener('reset', () => {
      availabilityError.textContent = '';
      availability.removeAttribute('aria-invalid');
    });
  }
  let sendApplication;
  const sendLocally = async (fields) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    const result = await response.json();
    return response.ok ? result : { message: result.message };
  };

  const connectRecruitService = async () => {
    try {
      if (['127.0.0.1', 'localhost'].includes(window.location.hostname)) {
        const response = await fetch(endpoint, { cache: 'no-store' });
        if (response.ok && (await response.json()).accepting === true) sendApplication = sendLocally;
      } else if (window.location.protocol === 'https:') {
        const { createFirebaseRecruitSender } = await import('./firebase-recruit.js');
        sendApplication = await createFirebaseRecruitSender();
      }
      submit.disabled = !sendApplication;
    } catch {
      // Leave the form disabled when the configured service is unavailable.
    }
  };

  recruitForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = '正在送出應徵…';
    try {
      const result = await sendApplication(Object.fromEntries(new FormData(recruitForm)));
      if (!result.id) {
        status.textContent = result.message ?? '目前無法送出，請稍後再試。';
        return;
      }
      recruitForm.reset();
      status.textContent = '已收到應徵。';
    } catch {
      status.textContent = '無法確認是否收到應徵。請先確認收件紀錄再重試。';
    } finally {
      submit.disabled = false;
    }
  });
  connectRecruitService();
}

const siteIntro = document.querySelector('[data-site-intro]');
const stickerSections = [...document.querySelectorAll(
  '.hero, .home-preview, .home-first-visit, .menu-content, .staff-heading, .visit-note, .visit-manager, .recruit-hero, .recruit-roles, .recruit-apply'
)];
const stickerImages = ['櫻桃裝飾.png', '星星裝飾.png'];
const stickerStart = Math.floor(Math.random() * stickerImages.length);
const startOnRight = Math.random() < .5;

if (stickerSections.length === 1) stickerSections.push(stickerSections[0]);
stickerSections.forEach((section, index) => {
  section.classList.add('sticker-surface');
  const sticker = document.createElement('img');
  sticker.className = 'page-sticker';
  sticker.alt = '';
  sticker.loading = 'lazy';
  const stickerImage = stickerImages[(index + stickerStart) % stickerImages.length];
  const maxTilt = stickerImage === '櫻桃裝飾.png' ? 7 : 24;
  sticker.src = `assets/images/${stickerImage}`;
  sticker.dataset.side = (index % 2 === 0) === startOnRight ? 'right' : 'left';
  sticker.style.setProperty('--sticker-top', `${18 + Math.random() * 59}%`);
  sticker.style.setProperty('--sticker-width', `${68 + Math.random() * 44}px`);
  sticker.style.setProperty('--sticker-angle', `${(Math.random() * 2 - 1) * maxTilt}deg`);
  section.append(sticker);
});

const introEnabled = document.documentElement.classList.contains('play-neon-intro');
const finishSiteIntro = () => {
  document.documentElement.classList.remove('play-neon-intro');
  siteIntro?.remove();
};
if (introEnabled && siteIntro) {
  siteIntro.addEventListener('animationend', (event) => {
    if (event.target === siteIntro && event.animationName === 'neon-intro-dismiss') finishSiteIntro();
  });
  siteIntro.querySelector('[data-intro-skip]')?.addEventListener('click', finishSiteIntro);
} else {
  siteIntro?.remove();
}

// ClickSpark effect adapted to the site's dependency-free HTML/CSS/JS setup.
const clickSparkLayer = document.createElement('canvas');
clickSparkLayer.className = 'click-spark-layer';
clickSparkLayer.setAttribute('aria-hidden', 'true');
document.body.prepend(clickSparkLayer);

const sparkContext = clickSparkLayer.getContext('2d');
const sparkColors = ['#fb3eb4', '#a373f6', '#c4fabb', '#fff7ba'];
const sparkBursts = [];
const sparkMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const sparkConfig = { count: 8, size: 8, radius: 34, duration: 480, gravity: 0.18 };
let sparkFrame = 0;
let lastSparkPointer = { time: 0, x: 0, y: 0 };

const resizeSparkLayer = () => {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  clickSparkLayer.width = Math.ceil(window.innerWidth * ratio);
  clickSparkLayer.height = Math.ceil(window.innerHeight * ratio);
  clickSparkLayer.style.width = `${window.innerWidth}px`;
  clickSparkLayer.style.height = `${window.innerHeight}px`;
  sparkContext?.setTransform(ratio, 0, 0, ratio, 0, 0);
};

const drawSparkStar = (context, x, y, radius, rotation) => {
  context.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const angle = rotation + (Math.PI * point) / 4;
    const distance = point % 2 === 0 ? radius : radius * 0.2;
    const px = x + Math.cos(angle) * distance;
    const py = y + Math.sin(angle) * distance;
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
};

const startSparkBurst = (x, y) => {
  if (!sparkContext || sparkMotionReduced.matches) return;
  const sparks = Array.from({ length: sparkConfig.count }, (_, index) => ({
    angle: (Math.PI * 2 * index) / sparkConfig.count + (Math.random() - 0.5) * 0.18,
    distance: sparkConfig.radius * (0.78 + Math.random() * 0.44),
    size: sparkConfig.size * (0.75 + Math.random() * 0.5),
    color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
    rotation: Math.random() * Math.PI,
  }));
  sparkBursts.push({ x, y, start: performance.now(), sparks });
  if (sparkBursts.length > 32) sparkBursts.shift();
  if (!sparkFrame) sparkFrame = requestAnimationFrame(drawSparkBursts);
};

function drawSparkBursts(now) {
  sparkFrame = 0;
  if (!sparkContext) return;
  sparkContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let burstIndex = sparkBursts.length - 1; burstIndex >= 0; burstIndex -= 1) {
    const burst = sparkBursts[burstIndex];
    const progress = Math.min((now - burst.start) / sparkConfig.duration, 1);
    const eased = 1 - (1 - progress) ** 3;
    burst.sparks.forEach((spark) => {
      const travel = spark.distance * eased;
      const x = burst.x + Math.cos(spark.angle) * travel;
      const y = burst.y + Math.sin(spark.angle) * travel + sparkConfig.gravity * 500 * (progress ** 2) * 0.5;
      sparkContext.save();
      sparkContext.globalAlpha = 1 - progress;
      sparkContext.fillStyle = spark.color;
      sparkContext.shadowColor = spark.color;
      sparkContext.shadowBlur = 5;
      drawSparkStar(sparkContext, x, y, spark.size * (1 - progress * 0.45), spark.rotation + progress * 0.35);
      sparkContext.restore();
    });
    if (progress >= 1) sparkBursts.splice(burstIndex, 1);
  }
  if (sparkBursts.length) sparkFrame = requestAnimationFrame(drawSparkBursts);
}

document.addEventListener('pointerdown', (event) => {
  if (event.target instanceof Element && event.target.closest('[data-site-intro]')) return;
  if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
  lastSparkPointer = { time: performance.now(), x: event.clientX, y: event.clientY };
  startSparkBurst(event.clientX, event.clientY);
}, true);

document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('[data-site-intro]')) return;
  if (event.detail !== 0) {
    const recentPointer = performance.now() - lastSparkPointer.time < 700
      && Math.hypot(event.clientX - lastSparkPointer.x, event.clientY - lastSparkPointer.y) < 12;
    if (!recentPointer) startSparkBurst(event.clientX, event.clientY);
    return;
  }
  const target = event.target instanceof Element ? event.target : document.body;
  const bounds = target.getBoundingClientRect();
  startSparkBurst(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
}, true);

window.addEventListener('resize', resizeSparkLayer, { passive: true });
resizeSparkLayer();

const animatedContent = document.querySelectorAll('[data-animated-content], .home-preview-card, .site-footer, .page-sticker');
const contentMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (animatedContent.length && !contentMotionReduced && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('has-scroll-reveal');
  const contentObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.1 });
  animatedContent.forEach((element) => contentObserver.observe(element));
}

const menuTextLoop = document.querySelector('[data-text-loop]');
if (menuTextLoop) {
  const svg = menuTextLoop.querySelector('svg');
  const track = menuTextLoop.querySelector('[data-loop-track]');
  const head = menuTextLoop.querySelector('[data-loop-head]');
  const tail = menuTextLoop.querySelector('[data-loop-tail]');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const phraseUnit = '變好吃的魔法 真的　✦　';
  const measure = document.createElementNS(svgNamespace, 'text');
  measure.classList.add('menu-text-loop-measure');
  measure.setAttribute('font-size', '46');
  measure.setAttribute('font-weight', '900');
  measure.setAttribute('letter-spacing', '12');
  measure.textContent = phraseUnit;
  svg.append(measure);

  const pathLength = track.getTotalLength();
  const unitLength = Math.max(measure.getComputedTextLength(), 1);
  const loopText = phraseUnit.repeat(Math.max(1, Math.floor(pathLength / unitLength)));
  [head, tail].forEach((pathText) => {
    pathText.textContent = loopText;
    pathText.parentElement.setAttribute('textLength', String(pathLength));
    pathText.parentElement.setAttribute('lengthAdjust', 'spacing');
  });
  measure.remove();

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let travel = 0;
  let speed = motionPreference.matches ? 0 : 70;
  let previousTime = 0;
  let animationFrame = 0;
  let isVisible = true;
  const updateTextPosition = () => {
    head.setAttribute('startOffset', String(travel));
    tail.setAttribute('startOffset', String(travel - pathLength));
  };
  const animateTextLoop = (time) => {
    animationFrame = 0;
    if (!isVisible || document.hidden || motionPreference.matches) return;
    if (previousTime) {
      const delta = Math.min((time - previousTime) / 1000, 0.05);
      travel = (travel + speed * delta) % pathLength;
      updateTextPosition();
    }
    previousTime = time;
    animationFrame = requestAnimationFrame(animateTextLoop);
  };
  const startTextLoop = () => {
    if (!animationFrame && isVisible && !document.hidden && !motionPreference.matches) {
      previousTime = 0;
      animationFrame = requestAnimationFrame(animateTextLoop);
    }
  };
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      speed = 0;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      updateTextPosition();
    } else {
      speed = 70;
      startTextLoop();
    }
  });
  document.addEventListener('visibilitychange', startTextLoop);
  const loopObserver = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible) startTextLoop();
    else {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
  });
  loopObserver.observe(menuTextLoop);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(animationFrame);
    loopObserver.disconnect();
  }, { once: true });
  updateTextPosition();
  document.fonts?.ready.then(updateTextPosition).catch(() => {});
  startTextLoop();
}

const pageMenu = document.querySelector('.bubble-overlay');
const pageMenuToggle = document.querySelector('.menu-sticker');
const setPageMenu = (open) => {
  if (!pageMenu || !pageMenuToggle) return;
  document.body.classList.toggle('menu-open', open);
  pageMenu.classList.toggle('open', open);
  pageMenu.setAttribute('aria-hidden', String(!open));
  pageMenuToggle.setAttribute('aria-expanded', String(open));
  if (open) pageMenu.querySelector('a')?.focus();
  else pageMenuToggle.focus();
};
pageMenuToggle?.addEventListener('click', () => setPageMenu(pageMenuToggle.getAttribute('aria-expanded') !== 'true'));
document.querySelector('.bubble-menu-backdrop')?.addEventListener('click', () => setPageMenu(false));
pageMenu?.addEventListener('click', (event) => { if (event.target === pageMenu) setPageMenu(false); });
pageMenu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setPageMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && pageMenuToggle?.getAttribute('aria-expanded') === 'true') setPageMenu(false);
});

document.querySelectorAll('.home-preview').forEach((preview) => {
  const row = preview.querySelector('.home-preview-cards');
  const prev = preview.querySelector('[data-preview-prev]');
  const next = preview.querySelector('[data-preview-next]');
  const [first, second] = row.children;
  const updateArrows = () => {
    prev.setAttribute('aria-disabled', String(row.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(row.scrollLeft + row.clientWidth >= row.scrollWidth - 1));
  };
  const move = (button, direction) => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const distance = second.offsetLeft - first.offsetLeft;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: direction * distance, behavior: reducedMotion ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => move(prev, -1));
  next.addEventListener('click', () => move(next, 1));
  row.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);
  updateArrows();
});

const carousel = document.querySelector('[data-carousel]');
if (carousel) {
  const slides = [...carousel.querySelectorAll('.slide')];
  const dots = carousel.querySelector('.carousel-dots');
  const video = carousel.querySelector('[data-welcome-video]');
  const videoControls = carousel.querySelector('[data-video-controls]');
  const playButton = carousel.querySelector('[data-video-play]');
  const soundButton = carousel.querySelector('[data-video-sound]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;

  const playVideo = () => video.play().catch(() => {});
  const updateVideoControls = () => {
    playButton.toggleAttribute('data-active', !video.paused);
    soundButton.toggleAttribute('data-active', !video.muted);
    playButton.title = video.paused ? '播放影片' : '暫停影片';
    soundButton.title = video.muted ? '開啟聲音' : '關閉聲音';
    playButton.setAttribute('aria-label', playButton.title);
    soundButton.setAttribute('aria-label', soundButton.title);
  };
  playButton.addEventListener('click', () => {
    if (video.paused) playVideo();
    else video.pause();
  });
  soundButton.addEventListener('click', () => {
    video.muted = !video.muted;
    updateVideoControls();
    if (!video.muted) playVideo();
  });
  ['play', 'pause', 'volumechange'].forEach((event) => video.addEventListener(event, updateVideoControls));
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) video.pause();
  });

  const goTo = (nextIndex) => {
    index = (nextIndex + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      slide.style.transform = `translateX(-${index * 100}%)`;
      slide.setAttribute('aria-hidden', String(slideIndex !== index));
    });
    [...dots.children].forEach((dot, dotIndex) => {
      dot.setAttribute('aria-current', String(dotIndex === index));
    });
    const showsVideo = slides[index].contains(video);
    videoControls.hidden = !showsVideo;
    if (!showsVideo) video.pause();
    else if (!reducedMotion.matches) playVideo();
  };

  slides.forEach((_, slideIndex) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', slideIndex === 0 ? '顯示首頁影片' : `顯示第 ${slideIndex} 張照片`);
    dot.addEventListener('click', () => goTo(slideIndex));
    dots.append(dot);
  });

  carousel.querySelector('[data-prev]').addEventListener('click', () => goTo(index - 1));
  carousel.querySelector('[data-next]').addEventListener('click', () => goTo(index + 1));
  goTo(0);
}

const filterButtons = document.querySelectorAll('[data-filter]');
const menuCards = document.querySelectorAll('.menu-card[data-category]');
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    menuCards.forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.category !== filter;
    });
  });
});

const menuDialog = document.querySelector('[data-menu-dialog]');
const menuDetailImage = menuDialog?.querySelector('[data-menu-detail-image]');
const menuDetailTitle = menuDialog?.querySelector('[data-menu-detail-title]');
const menuDetailScroll = menuDialog?.querySelector('.menu-detail-scroll');
const menuDetailDescription = menuDialog?.querySelector('[data-menu-detail-description]');
const defaultMenuDescription = menuDetailDescription?.firstElementChild;
document.querySelectorAll('[data-menu-detail]').forEach((card) => {
  card.addEventListener('click', () => {
    const image = card.querySelector('img');
    if (!menuDialog || !menuDetailImage || !menuDetailTitle || !image) return;
    menuDetailImage.src = image.src;
    menuDetailImage.alt = image.alt;
    menuDetailTitle.textContent = card.dataset.detail ?? image.alt;
    const story = card.dataset.storyId && document.getElementById(card.dataset.storyId);
    menuDetailDescription?.replaceChildren(
      story ? story.content.cloneNode(true) : defaultMenuDescription.cloneNode(true)
    );
    menuDialog.showModal();
    if (menuDetailScroll) menuDetailScroll.scrollTop = 0;
  });
});
menuDialog?.querySelector('.menu-detail-close')?.addEventListener('click', () => menuDialog.close());
menuDialog?.addEventListener('click', (event) => { if (event.target === menuDialog) menuDialog.close(); });

const linkedCard = document.getElementById(window.location.hash.slice(1));
if (linkedCard?.matches('[data-menu-detail]')) linkedCard.click();

const staffGallery = document.querySelector('[data-staff-gallery]');
if (staffGallery) {
  const staffSlides = [...staffGallery.querySelectorAll('[data-staff-slide]')];
  const staffStatus = document.querySelector('[data-staff-status]');
  let activeStaff = 0;

  const showStaff = (nextIndex) => {
    const focusWasOnCard = staffSlides[activeStaff].contains(document.activeElement);
    activeStaff = (nextIndex + staffSlides.length) % staffSlides.length;
    staffSlides.forEach((slide, index) => {
      slide.classList.remove('is-active', 'is-before', 'is-after');
      const offset = (index - activeStaff + staffSlides.length) % staffSlides.length;
      if (offset === 0) slide.classList.add('is-active');
      else if (offset === 1) slide.classList.add('is-after');
      else if (offset === staffSlides.length - 1) slide.classList.add('is-before');
      slide.setAttribute('aria-hidden', String(offset !== 0));
      slide.inert = offset !== 0;
    });
    if (focusWasOnCard) staffSlides[activeStaff].querySelector('[data-staff-detail]')?.focus({ preventScroll: true });

    const name = staffSlides[activeStaff].querySelector('.staff-caption strong')?.textContent?.trim() ?? '';
    if (staffStatus) staffStatus.textContent = `${name} ・ ${String(activeStaff + 1).padStart(2, '0')} / ${String(staffSlides.length).padStart(2, '0')}`;
  };

  document.querySelector('[data-staff-prev]')?.addEventListener('click', () => showStaff(activeStaff - 1));
  document.querySelector('[data-staff-next]')?.addEventListener('click', () => showStaff(activeStaff + 1));
  staffGallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showStaff(activeStaff + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showStaff(activeStaff - 1);
    }
  });

  const staffDialog = document.querySelector('[data-staff-dialog]');
  const detailImage = staffDialog?.querySelector('[data-detail-image]');
  const detailArt = detailImage?.parentElement;
  const fullArtDialog = document.getElementById('staff-full-art');
  const fullArtImage = fullArtDialog?.querySelector('img');
  detailArt?.addEventListener('click', () => {
    if (!fullArtDialog || !fullArtImage || !detailImage.hasAttribute('src')) return;
    fullArtImage.src = detailImage.src;
    fullArtImage.alt = detailImage.alt;
    fullArtDialog.showModal();
  });
  fullArtDialog?.querySelector('.staff-detail-close')?.addEventListener('click', () => fullArtDialog.close());
  fullArtDialog?.addEventListener('click', (event) => {
    if (event.target === fullArtDialog) fullArtDialog.close();
  });
  const staffBio = staffDialog?.querySelector('[data-staff-bio]');
  const staffBioTitle = staffBio?.querySelector('[data-staff-bio-title]');
  const staffBioText = staffBio?.querySelector('[data-staff-bio-text]');
  staffSlides.forEach((slide) => {
    const card = slide.querySelector('[data-staff-detail]');
    card?.addEventListener('click', () => {
      const image = card.querySelector('img');
      if (!staffDialog || !detailImage || !detailArt) return;
      detailArt.hidden = !image;
      if (image) detailImage.src = image.src;
      else detailImage.removeAttribute('src');
      detailImage.alt = image?.alt ?? '';
      detailImage.classList.toggle('staff-detail-chikage', Boolean(image?.classList.contains('staff-photo-chikage')));
      const name = card.querySelector('.staff-caption strong').textContent.trim();
      const story = card.dataset.storyId && document.getElementById(card.dataset.storyId);
      staffDialog.setAttribute('aria-label', story ? `${name}的介紹` : detailImage.alt);
      staffDialog.classList.toggle('has-bio', Boolean(story));
      staffDialog.classList.toggle('has-no-art', !image);
      staffBio.hidden = !story;
      staffBioTitle.textContent = story ? name : '';
      staffBioText.replaceChildren(...(story ? [story.content.cloneNode(true)] : []));
      staffDialog.showModal();
      staffDialog.scrollTop = 0;
      staffBio.scrollTop = 0;
    });
  });
  staffDialog?.querySelector('.staff-detail-close')?.addEventListener('click', () => staffDialog.close());
  staffDialog?.addEventListener('click', (event) => { if (event.target === staffDialog) staffDialog.close(); });

  const linkedStaff = staffSlides.indexOf(linkedCard?.closest('[data-staff-slide]'));
  showStaff(Math.max(0, linkedStaff));
  if (linkedStaff >= 0 && linkedCard.matches('[data-staff-detail]')) linkedCard.click();
}
