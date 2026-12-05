import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, type LayoutChangeEvent } from 'react-native';

/**
 * Computes extra bottom clearance needed when the Android soft keyboard opens.
 * On Android <= 14 (`adjustResize`), the OS shrinks the view so extra padding is 0.
 * On Android 15+ (`edgeToEdgeEnabled=true`), views stay full-height so this returns
 * the exact keyboard height to shrink child WebViews/ScrollViews cleanly above it.
 */
export function useAndroidKeyboardPadding() {
  const [keyboardPadding, setKeyboardPadding] = useState(0);
  const baseHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const keyboardOpenRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onContainerLayout = useCallback((event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    currentHeightRef.current = height;
    if (!keyboardOpenRef.current && height > baseHeightRef.current) {
      baseHeightRef.current = height;
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      keyboardOpenRef.current = true;
      const kbHeight = e.endCoordinates?.height || 0;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        const osShrunk =
          baseHeightRef.current > 0
            ? Math.max(0, baseHeightRef.current - currentHeightRef.current)
            : 0;
        setKeyboardPadding(Math.max(0, kbHeight - osShrunk));
      }, 60);
    });

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      keyboardOpenRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      setKeyboardPadding(0);
    });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return { keyboardPadding, onContainerLayout };
}
