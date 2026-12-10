/* ==========================================================================
   THE ALDERTON — Smooth Scroll, Reveals, Parallax & Booking Bar Logic
   ========================================================================== */
document.documentElement.classList.add("js-anim");
document.addEventListener("DOMContentLoaded", () => {
  /* 1. Inertial Smooth Scroll (Lenis 1.3.29) */
  let lenis = null;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (typeof Lenis !== "undefined" && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  /* 2. Sticky Header State + Subtle Hero Parallax */
  const header = document.querySelector(".site-header");
  const heroMedia = document.querySelector(".hero__media");
  const isDesktop = () => window.innerWidth > 900;

  const handleScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 40);
    }
    if (
      heroMedia &&
      !prefersReducedMotion &&
      isDesktop() &&
      y < window.innerHeight * 1.2
    ) {
      heroMedia.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
    }
  };

  if (lenis) {
    lenis.on("scroll", handleScroll);
  } else {
    window.addEventListener("scroll", handleScroll, { passive: true });
  }
  handleScroll();

  /* 3. Scroll Reveal Choreography (Text & Curtain Image Reveals) */
  const revealTargets = document.querySelectorAll(".reveal, .reveal-img");

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.02,
        rootMargin: "0px 0px 80px 0px",
      },
    );

    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* 4. Accessible Mobile Drawer */
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  const closeDrawer = () => {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.classList.remove("is-open");
    mobileDrawer.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
    document.body.style.overflow = "";
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const opening = !mobileDrawer.classList.contains("is-open");
      menuToggle.classList.toggle("is-open", opening);
      mobileDrawer.classList.toggle("is-open", opening);
      menuToggle.setAttribute("aria-expanded", String(opening));
      mobileDrawer.setAttribute("aria-hidden", String(!opening));

      if (opening) {
        if (lenis) lenis.stop();
        document.body.style.overflow = "hidden";
      } else {
        if (lenis) lenis.start();
        document.body.style.overflow = "";
      }
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) closeDrawer();
    });
  }

  /* 5. Booking Bar Default Dates & Smart Handoff */
  const checkInInput = document.getElementById("barCheckIn");
  const checkOutInput = document.getElementById("barCheckOut");
  const bookingForm = document.getElementById("heroBookingBar");

  const formatDate = (date) => date.toISOString().split("T")[0];

  if (checkInInput && checkOutInput) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const threeDaysOut = new Date(today);
    threeDaysOut.setDate(today.getDate() + 3);

    checkInInput.min = formatDate(today);
    checkInInput.value = formatDate(tomorrow);
    checkOutInput.min = formatDate(tomorrow);
    checkOutInput.value = formatDate(threeDaysOut);

    checkInInput.addEventListener("change", () => {
      const selected = new Date(checkInInput.value);
      const nextDay = new Date(selected);
      nextDay.setDate(selected.getDate() + 1);
      checkOutInput.min = formatDate(nextDay);
      if (new Date(checkOutInput.value) <= selected) {
        checkOutInput.value = formatDate(nextDay);
      }
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const params = new URLSearchParams({
        checkin: checkInInput?.value || "",
        checkout: checkOutInput?.value || "",
        guests: document.getElementById("barGuests")?.value || "2",
        suite: document.getElementById("barSuite")?.value || "Alderton King",
      });
      window.location.href = `contact.html?${params.toString()}`;
    });
  }
});
