import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, Platform, Dimensions, ScrollView, Image } from "react-native";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const { width, height } = Dimensions.get("window");
const TOTAL_FRAMES = 240;
const ZOOM_FACTOR = 1.35;
const FEATURES = ["Live Tracking", "Crowd Levels", "Conductor Tools", "Admin Panel"];

// Pre-define paths for the 240 frames
const framePaths = Array.from({ length: TOTAL_FRAMES }, (_, i) => {
  const num = i.toString().padStart(3, "0");
  return `/frames/frame-${num}.webp`;
});

export default function LandingScreen({ navigation }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const scrollViewRef = useRef(null);
  
  const [loadedCount, setLoadedCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(false);
  
  // Store canvas images in memory Ref
  const imagesRef = useRef([]);

  // --- Preloader Logic ---
  useEffect(() => {
    let loaded = 0;
    const imgArray = [];

    framePaths.forEach((src, idx) => {
      const img = new window.Image();
      img.src = src;
      img.onload = () => {
        loaded++;
        setLoadedCount(Math.floor((loaded / TOTAL_FRAMES) * 100));
        if (loaded === TOTAL_FRAMES) {
          setIsLoaded(true);
          drawFrame(0, true); // draw first frame
        }
      };
      imgArray[idx] = img;
    });

    imagesRef.current = imgArray;
  }, []);

  // --- Canvas Renderer ---
  const drawFrame = (index, initialDraw = false) => {
    if (!canvasRef.current || !imagesRef.current[index]) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Expand canvas size dynamically based on window
    if (initialDraw || canvas.width !== window.innerWidth) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    const img = imagesRef.current[index];
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.width;
    const ih = img.height;

    // Calculate 'object-fit: cover' aspect ratio bound to zoom
    const scale = Math.max(cw / iw, ch / ih) * ZOOM_FACTOR;
    const dw = iw * scale;
    const dh = ih * scale;

    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, iw, ih, dx, dy, dw, dh);
  };

  // --- Scroll Tracking via React Native ScrollView ---
  const handleScroll = (event) => {
    if (!isLoaded) return;
    
    const scrollPos = event.nativeEvent.contentOffset.y;
    const windowHeight = event.nativeEvent.layoutMeasurement.height;
    const docHeight = event.nativeEvent.contentSize.height;
    const maxScroll = Math.max(1, docHeight - windowHeight); // Prevent divide by zero

    setIsAtBottom(maxScroll - scrollPos < windowHeight / 2);

    let scrollFraction = scrollPos / maxScroll;
    scrollFraction = Math.max(0, Math.min(1, scrollFraction));

    const frameIndex = Math.min(
      TOTAL_FRAMES - 1,
      Math.floor(scrollFraction * TOTAL_FRAMES)
    );

    if (frameIndex !== currentFrameIndex) {
      setCurrentFrameIndex(frameIndex);
      window.requestAnimationFrame(() => drawFrame(frameIndex));
    }
  };

  // Re-draw on window resize
  useEffect(() => {
    if (!isLoaded) return;
    const resizeHandler = () => drawFrame(currentFrameIndex);
    window.addEventListener("resize", resizeHandler);
    return () => window.removeEventListener("resize", resizeHandler);
  }, [isLoaded, currentFrameIndex]);

  // --- GSAP Mouse Parallax ---
  useGSAP(() => {
    if (!isLoaded) return;

    const handleMouseMove = (e) => {
      const { innerWidth, innerHeight } = window;
      const xObj = (e.clientX / innerWidth) - 0.5;
      const yObj = (e.clientY / innerHeight) - 0.5;

      gsap.to(containerRef.current, {
        x: -xObj * 40,
        y: -yObj * 40,
        duration: 1,
        ease: "power2.out",
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, { dependencies: [isLoaded] });

  // --- GSAP Entrance ---
  useGSAP(() => {
    if (!isLoaded) return;
    gsap.fromTo(".fade-up-initial", 
      { opacity: 0, y: 30 }, 
      { opacity: 1, y: 0, duration: 1, stagger: 0.15, ease: "power3.out", delay: 0.2 }
    );
  }, { dependencies: [isLoaded] });

  // Navigation handlers
  const handleScrollClick = () => {
    if (!scrollViewRef.current) return;
    
    if (isAtBottom) {
      scrollViewRef.current.scrollTo({ y: 0, animated: true });
    } else {
      scrollViewRef.current.scrollToEnd({ animated: true });
    }
  };

  return (
    <View style={styles.rootContainer}>
      
      {/* --- Preloader Overlay --- */}
      <div 
        style={{
          position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", backgroundColor: "#000",
          opacity: isLoaded ? 0 : 1, transition: "opacity 1s ease-in-out",
          pointerEvents: isLoaded ? "none" : "auto"
        }}
      >
        <Text style={{ color: "#FFF", fontSize: 48, fontWeight: "bold", fontFamily: "Georgia, serif" }}>
          {loadedCount}%
        </Text>
        <View style={{ width: 200, height: 2, backgroundColor: "rgba(255,255,255,0.2)", marginTop: 24, borderRadius: 2, overflow: "hidden" }}>
          <View style={{ height: "100%", backgroundColor: "#FFF", width: `${loadedCount}%`, transition: "width 0.3s ease-out" }} />
        </View>
      </div>

      {/* --- Fixed Cinematic Canvas Background --- */}
      <View style={styles.fixedBackground}>
        <div 
          ref={containerRef}
          style={{ width: "100%", height: "100%", position: "absolute", inset: 0, overflow: "hidden" }}
        >
          <canvas 
            ref={canvasRef} 
            style={{ width: "100%", height: "100%", display: "block", transform: "scale(1.05)" }} 
          />
          {/* Subtle dark gradient overlay to ensure text is always readable */}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.8) 100%)" }} />
        </div>
      </View>

      {/* --- ScrollView layer capturing user scroll --- */}
      <ScrollView
        ref={scrollViewRef}
        style={[styles.scrollView, { opacity: isLoaded ? 1 : 0 }]}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16} // 60fps tracking
        showsVerticalScrollIndicator={false}
      >
        
        {/* Fixed Navbar */}
        <View style={styles.fixedNavbar}>
          <View style={styles.navBrandContainer}>
            <Text style={styles.navBrandText}>
              Bus <Text style={styles.navBrandTextBold}>Buddy</Text>
            </Text>
          </View>
          
          <Pressable 
            style={({ pressed }) => [styles.navLoginBtn, pressed && styles.btnPressed]}
            onPress={() => navigation.navigate("Login")}
          >
            <Text style={styles.navLoginBtnText}>Login</Text>
          </Pressable>
        </View>

        {/* Narrative Sections Spaced out vertically */}
        <View style={styles.narrativeTrack}>
          
          {/* Section 1: The Hook (Starts at top) */}
          <View style={styles.section}>
            <View style={styles.contentBlock}>
              <Text style={styles.heroTitle} className="fade-up-initial">
                Where every{"\n"}
                <Text style={styles.heroMuted}>journey</Text> begins{"\n"}
                <Text style={styles.heroMuted}>with clarity.</Text>
              </Text>
              <Text style={styles.heroSubtitle} className="fade-up-initial">
                Track buses in real-time, avoid overcrowding, and master your city commute.
              </Text>
            </View>
          </View>

          {/* Section 2: For Passengers (Precision) */}
          <View style={styles.sectionRightWide}>
            <View style={[styles.contentBlockWide, styles.glassPanel]}>
              <Text style={styles.sectionKicker}>For Passengers</Text>
              <Text style={styles.sectionTitleLarge}>Travel with precision.</Text>
              <Text style={styles.sectionBodyLarge}>
                Never wait blindly again. Our ecosystem provides ultra-precise GPS tracking, 
                AI-powered crowd density analysis, and hyper-accurate ETAs derived from 
                real-time traffic patterns.
              </Text>
              
              <View style={styles.imageGrid}>
                <View style={styles.imageCard}>
                  <Image source={{ uri: "/live_tracking.png" }} style={styles.featureImage} />
                  <Text style={styles.featureLabel}>Live GPS</Text>
                </View>
                <View style={styles.imageCard}>
                  <Image source={{ uri: "/crowd_occupancy.png" }} style={styles.featureImage} />
                  <Text style={styles.featureLabel}>Crowd Density</Text>
                </View>
              </View>

              <View style={[styles.pillRow, { marginTop: 24 }]}>
                {["Real-time GPS", "AI Predictions", "Smart Alerts"].map((f) => (
                  <View key={f} style={styles.pill}>
                    <Text style={styles.pillText}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Section 3: Smart Insights (Passenger Only) */}
          <View style={styles.sectionLeftWide}>
            <View style={[styles.contentBlockWide, styles.glassPanelDark]}>
              <Text style={styles.sectionKicker}>Your Personal Concierge</Text>
              <Text style={styles.sectionTitleLarge}>Commute smarter, not harder.</Text>
              <Text style={styles.sectionBodyLarge}>
                Unlock personalized travel insights. Track your most frequent routes, 
                save favorite stops, and receive proactive notifications about service 
                disruptions before they affect your journey.
              </Text>
              
              <View style={styles.fullWidthImageContainer}>
                <Image 
                  source={{ uri: "/passenger_insights.png" }} 
                  style={styles.fullWidthFeatureImage} 
                  resizeMode="cover"
                />
              </View>

              <View style={[styles.pillRow, { marginTop: 24 }]}>
                {["History Insights", "Fav Routes", "Proactive Alerts"].map((f) => (
                  <View key={f} style={styles.pillDark}>
                    <Text style={styles.pillTextDark}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          {/* Section 4: The Destination */}
          <View style={styles.sectionCenterEnd}>
            <View style={[styles.ctaCard]}>
              <Text style={styles.ctaHeadingLarge}>Ready to elevate your commute?</Text>
              <Text style={styles.ctaBodyLarge}>
                Join thousands of smarter travelers today. Experience the future of urban transit.
              </Text>

              <Pressable
                style={({ pressed }) => [styles.btnPrimary, pressed && styles.btnPressed]}
                onPress={() => navigation.navigate("Login")}
              >
                <Text style={styles.btnPrimaryText}>Login →</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.btnSecondary, pressed && styles.btnSecondaryPressed]}
                onPress={() => navigation.navigate("Register")}
              >
                <Text style={styles.btnSecondaryText}>Create Passenger Account</Text>
              </Pressable>
            </View>
          </View>

        </View>

      </ScrollView>

      {/* Global Scroll Indicator */}
      <View style={styles.floatingScrollHint}>
         <Pressable 
            onPress={handleScrollClick}
            style={({pressed}) => [{ 
               alignItems: "center",  
               opacity: pressed ? 0.7 : 1,
               backgroundColor: "rgba(0,0,0,0.4)",
               paddingHorizontal: 16,
               paddingVertical: 8,
               borderRadius: 30,
               borderWidth: 1,
               borderColor: "rgba(255,255,255,0.1)"
            }]}
          >
            <Text style={{color: "rgba(255,255,255,0.8)", fontSize: 13, textTransform: "uppercase", letterSpacing: 1.5 }}>
              {isAtBottom ? "Back to top ↑" : "Scroll to explore ↓"}
            </Text>
          </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: "#000",
  },
  fixedBackground: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    pointerEvents: "none"
  },
  scrollView: {
    flex: 1,
    zIndex: 10,
  },
  // Ensure we allocate roughly 5 screen heights worth of spacing for the scroll to work
  scrollContent: {
    minHeight: height * 5,
    width: "100%",
  },

  fixedNavbar: {
    // Note: Since this is inside ScrollView it normally scrolls away.
    // However we'll make it fixed position to the viewport so it feels native to the page
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 32,
    paddingVertical: 24,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0))"
  },
  navBrandContainer: {
    justifyContent: "center",
  },
  navBrandText: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "300",
    letterSpacing: -1,
    fontFamily: "Inter, system-ui, sans-serif",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  navBrandTextBold: {
    fontWeight: "800",
    color: "#60A5FA", // A nice soft blue to make 'Buddy' pop
  },
  navLoginBtn: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 99,
  },
  navLoginBtnText: {
    color: "#000000",
    fontWeight: "700",
    fontSize: 14,
  },

  /* ── Layout & Sections ── */
  narrativeTrack: {
    width: "100%",
    flex: 1,
  },
  contentBlock: {
    maxWidth: 540,
  },
  contentBlockWide: {
    maxWidth: 800,
  },
  section: {
    height: height,
    display: "flex",
    justifyContent: "center",
    paddingHorizontal: "8%",
  },
  sectionRightWide: {
    height: height * 1.5,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: "8%",
  },
  sectionLeftWide: {
    height: height * 1.5,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    paddingHorizontal: "8%",
  },
  
  /* Feature Graphics */
  imageGrid: {
    flexDirection: "row",
    gap: 20,
    marginTop: 20,
  },
  imageCard: {
    flex: 1,
    height: 200,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  featureImage: {
    width: "100%",
    height: "100%",
  },
  featureLabel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    color: "#FFF",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  fullWidthImageContainer: {
    width: "100%",
    height: 350,
    borderRadius: 24,
    overflow: "hidden",
    marginTop: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  fullWidthFeatureImage: {
    width: "100%",
    height: "100%",
  },
  sectionCenterEnd: {
    height: height * 1.25, 
    display: "flex",
    justifyContent: "flex-end", 
    alignItems: "center",
    paddingHorizontal: "8%",
    paddingBottom: height * 0.15 
  },

  /* Typography */
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 84,
    fontWeight: "800",
    lineHeight: 88,
    letterSpacing: -2,
    marginBottom: 24,
    fontFamily: "Inter, system-ui, sans-serif", 
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 24,
  },
  heroMuted: {
    color: "rgba(255,255,255,0.45)",
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 24,
    lineHeight: 36,
    maxWidth: 600,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
    fontWeight: "500"
  },
  sectionKicker: {
    color: "#60A5FA",
    fontSize: 14,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: 16
  },
  sectionTitleLarge: {
    color: "#FFFFFF",
    fontSize: 52,
    fontWeight: "800",
    lineHeight: 60,
    letterSpacing: -1,
    marginBottom: 20,
    fontFamily: "Inter, system-ui, sans-serif",
  },
  sectionBodyLarge: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 20,
    lineHeight: 32,
    marginBottom: 32,
    fontWeight: "400"
  },

  /* ── Panels & Pills ── */
  glassPanel: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 24,
    padding: 32,
    ...Platform.select({ web: { backdropFilter: "blur(24px)", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" } })
  },
  glassPanelDark: {
    backgroundColor: "rgba(0,0,0,0.4)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    padding: 32,
    ...Platform.select({ web: { backdropFilter: "blur(24px)" } })
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  pillText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
  },
  pillDark: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  pillTextDark: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    fontWeight: "500",
  },

  /* ── CTA Card ── */
  ctaCard: {
    borderRadius: 32,
    padding: 48,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    maxWidth: 640,
    width: "100%",
    ...Platform.select({ web: { backdropFilter: "blur(32px)", boxShadow: "0 40px 80px rgba(0,0,0,0.8)" } }),
  },
  ctaHeadingLarge: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "800",
    marginBottom: 20,
    letterSpacing: -1,
    textAlign: "center"
  },
  ctaBodyLarge: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 20,
    lineHeight: 30,
    marginBottom: 40,
    textAlign: "center"
  },

  /* ── Buttons ── */
  btnPrimary: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginBottom: 12,
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  btnPrimaryText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  btnSecondary: {
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  btnSecondaryPressed: {
    opacity: 0.82,
  },
  btnSecondaryText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
    fontWeight: "500",
  },

  floatingScrollHint: {
    position: "absolute",
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
    pointerEvents: "box-none"
  }
});

