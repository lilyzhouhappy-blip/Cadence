import React from 'react';
import { Svg, Path, Circle, Line, Rect, Polyline } from 'react-native-svg';
import { StyleProp, View, ViewStyle } from 'react-native';

export type IconName =
  | 'play'
  | 'pause'
  | 'back15'
  | 'fwd15'
  | 'clarify'
  | 'dive'
  | 'ask'
  | 'bookmark'
  | 'bookmarkFill'
  | 'search'
  | 'chevronLeft'
  | 'chevronRight'
  | 'arrowRight'
  | 'map'
  | 'check'
  | 'lock'
  | 'globe'
  | 'plus'
  | 'sparkle'
  | 'close'
  | 'dot'
  | 'link'
  | 'mic'
  | 'send'
  | 'headphones'
  | 'clock'
  | 'layers'
  | 'source'
  | 'trash'
  | 'download'
  | 'share'
  | 'more'
  | 'flag'
  | 'edit'
  | 'star'
  | 'starFill'
  | 'user'
  | 'home'
  | 'prevLine'
  | 'nextLine'
  | 'skipPrev'
  | 'skipNext'
  | 'cc'
  | 'speaker'
  | 'refresh'
  | 'arrowUp'
  | 'arrowDown'
  | 'info'
  | 'mail'
  | 'doc';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = 24, color = '#1B1A16', strokeWidth = 1.7, style }: Props) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  const renderIcon = () => {
    switch (name) {
      case 'play':
        return (
          <Svg {...common} fill={color} stroke="none">
            <Path d="M8 5.5v13a1 1 0 0 0 1.5.87l11-6.5a1 1 0 0 0 0-1.74l-11-6.5A1 1 0 0 0 8 5.5z" />
          </Svg>
        );
      case 'pause':
        return (
          <Svg {...common} fill={color} stroke="none">
            <Rect x="6" y="5" width="4" height="14" rx="1.2" />
            <Rect x="14" y="5" width="4" height="14" rx="1.2" />
          </Svg>
        );
      case 'back15':
        return (
          <Svg {...common}>
            <Polyline points="3 4 3 10 9 10" />
            <Path d="M3.5 10a8.5 8.5 0 1 0 2.3-5.2" />
          </Svg>
        );
      case 'fwd15':
        return (
          <Svg {...common}>
            <Polyline points="21 4 21 10 15 10" />
            <Path d="M20.5 10a8.5 8.5 0 1 1-2.3-5.2" />
          </Svg>
        );
      case 'clarify':
        return (
          <Svg {...common}>
            <Path d="M9.2 18h5.6" />
            <Path d="M10 21h4" />
            <Path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.2 1.3 2.1l.1.3h4.8l.1-.3c.2-.9.6-1.5 1.3-2.1A6 6 0 0 0 12 3z" />
          </Svg>
        );
      case 'dive':
        return (
          <Svg {...common}>
            <Path d="M12 3v11" />
            <Path d="M7.5 9.5L12 14l4.5-4.5" />
            <Path d="M4.5 20h15" />
          </Svg>
        );
      case 'ask':
        return (
          <Svg {...common}>
            <Path d="M20 14.5a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z" />
            <Path d="M10.2 9.4a1.8 1.8 0 1 1 2.5 1.6c-.6.3-.8.7-.8 1.3" />
            <Circle cx="12" cy="14.4" r="0.4" fill={color} stroke="none" />
          </Svg>
        );
      case 'bookmark':
        return (
          <Svg {...common}>
            <Path d="M18 21l-6-4.2L6 21V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />
          </Svg>
        );
      case 'bookmarkFill':
        return (
          <Svg {...common} fill={color}>
            <Path d="M18 21l-6-4.2L6 21V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" stroke="none" />
          </Svg>
        );
      case 'search':
        return (
          <Svg {...common}>
            <Circle cx="11" cy="11" r="7" />
            <Line x1="21" y1="21" x2="16.5" y2="16.5" />
          </Svg>
        );
      case 'chevronLeft':
        return (
          <Svg {...common}>
            <Path d="M15 5l-7 7 7 7" />
          </Svg>
        );
      case 'chevronRight':
        return (
          <Svg {...common}>
            <Path d="M9 5l7 7-7 7" />
          </Svg>
        );
      case 'arrowRight':
        return (
          <Svg {...common}>
            <Line x1="4" y1="12" x2="19" y2="12" />
            <Path d="M13 6l6 6-6 6" />
          </Svg>
        );
      case 'map':
        return (
          <Svg {...common}>
            <Path d="M21 7H9" />
            <Path d="M21 12h-6" />
            <Path d="M21 17h-6" />
            <Rect x="3" y="5" width="3.5" height="3.5" rx="1" />
            <Rect x="3" y="10.25" width="3.5" height="3.5" rx="1" />
            <Rect x="3" y="15.5" width="3.5" height="3.5" rx="1" />
          </Svg>
        );
      case 'check':
        return (
          <Svg {...common}>
            <Path d="M20 6L9 17l-5-5" />
          </Svg>
        );
      case 'lock':
        return (
          <Svg {...common}>
            <Rect x="4.5" y="11" width="15" height="9.5" rx="2.2" />
            <Path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
          </Svg>
        );
      case 'globe':
        return (
          <Svg {...common}>
            <Circle cx="12" cy="12" r="9" />
            <Path d="M3 12h18" />
            <Path d="M12 3c2.6 2.4 4 5.6 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.6-4-9s1.4-6.6 4-9z" />
          </Svg>
        );
      case 'plus':
        return (
          <Svg {...common}>
            <Line x1="12" y1="5" x2="12" y2="19" />
            <Line x1="5" y1="12" x2="19" y2="12" />
          </Svg>
        );
      case 'sparkle':
        return (
          <Svg {...common} fill={color} stroke="none">
            <Path d="M12 2.5l1.9 5.7a3 3 0 0 0 1.9 1.9l5.7 1.9-5.7 1.9a3 3 0 0 0-1.9 1.9L12 21.5l-1.9-5.7a3 3 0 0 0-1.9-1.9L2.5 12l5.7-1.9a3 3 0 0 0 1.9-1.9z" />
          </Svg>
        );
      case 'close':
        return (
          <Svg {...common}>
            <Line x1="6" y1="6" x2="18" y2="18" />
            <Line x1="18" y1="6" x2="6" y2="18" />
          </Svg>
        );
      case 'dot':
        return (
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="5" fill={color} />
          </Svg>
        );
      case 'link':
        return (
          <Svg {...common}>
            <Path d="M10 13a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1 1" />
            <Path d="M14 11a4 4 0 0 0-5.7 0L5.5 13.8a4 4 0 0 0 5.7 5.7l1-1" />
          </Svg>
        );
      case 'mic':
        return (
          <Svg {...common}>
            <Rect x="9" y="3" width="6" height="11" rx="3" />
            <Path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
            <Line x1="12" y1="17.5" x2="12" y2="21" />
          </Svg>
        );
      case 'send':
        return (
          <Svg {...common}>
            <Line x1="21" y1="3" x2="11" y2="13" />
            <Path d="M21 3l-7 18-3.5-7.5L3 10z" />
          </Svg>
        );
      case 'headphones':
        return (
          <Svg {...common}>
            <Path d="M4 14v-2a8 8 0 0 1 16 0v2" />
            <Rect x="3.5" y="13" width="4" height="7" rx="1.6" />
            <Rect x="16.5" y="13" width="4" height="7" rx="1.6" />
          </Svg>
        );
      case 'clock':
        return (
          <Svg {...common}>
            <Circle cx="12" cy="12" r="8.5" />
            <Path d="M12 7.5V12l3 2" />
          </Svg>
        );
      case 'layers':
        return (
          <Svg {...common}>
            <Path d="M12 3l9 5-9 5-9-5 9-5z" />
            <Path d="M3 13l9 5 9-5" />
          </Svg>
        );
      case 'source':
        return (
          <Svg {...common}>
            <Circle cx="6" cy="6" r="2.2" />
            <Circle cx="6" cy="18" r="2.2" />
            <Circle cx="18" cy="12" r="2.2" />
            <Path d="M6 8.2v7.6" />
            <Path d="M6 12h6a3 3 0 0 0 3-3V8.2" />
          </Svg>
        );
      case 'trash':
        return (
          <Svg {...common}>
            <Path d="M4 7h16" />
            <Path d="M9 7V4.5h6V7" />
            <Path d="M6.5 7l1 13h9l1-13" />
            <Line x1="10" y1="11" x2="10" y2="16.5" />
            <Line x1="14" y1="11" x2="14" y2="16.5" />
          </Svg>
        );
      case 'download':
        return (
          <Svg {...common}>
            <Path d="M12 4v11" />
            <Path d="M7.5 10.5L12 15l4.5-4.5" />
            <Path d="M5 19.5h14" />
          </Svg>
        );
      case 'share':
        return (
          <Svg {...common}>
            <Path d="M12 3.5v11" />
            <Path d="M8 7.5l4-4 4 4" />
            <Path d="M7 11H5.5v9h13v-9H17" />
          </Svg>
        );
      case 'more':
        return (
          <Svg {...common} fill={color} stroke="none">
            <Circle cx="5.5" cy="12" r="1.8" />
            <Circle cx="12" cy="12" r="1.8" />
            <Circle cx="18.5" cy="12" r="1.8" />
          </Svg>
        );
      case 'flag':
        return (
          <Svg {...common}>
            <Path d="M5 21V4" />
            <Path d="M5 4.5h11l-2 4 2 4H5" />
          </Svg>
        );
      case 'edit':
        return (
          <Svg {...common}>
            <Path d="M4 20h4L19 9l-4-4L4 16z" />
            <Path d="M13.5 6.5l4 4" />
          </Svg>
        );
      case 'star':
        return (
          <Svg {...common}>
            <Path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
          </Svg>
        );
      case 'starFill':
        return (
          <Svg {...common} fill={color}>
            <Path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
          </Svg>
        );
      case 'user':
        return (
          <Svg {...common}>
            <Circle cx="12" cy="8.5" r="4" />
            <Path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
          </Svg>
        );
      case 'home':
        return (
          <Svg {...common}>
            <Path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />
          </Svg>
        );
      case 'prevLine':
        return (
          <Svg {...common}>
            <Path d="M11 6l-6 6 6 6" />
            <Path d="M19 6l-6 6 6 6" />
          </Svg>
        );
      case 'nextLine':
        return (
          <Svg {...common}>
            <Path d="M13 6l6 6-6 6" />
            <Path d="M5 6l6 6-6 6" />
          </Svg>
        );
      case 'skipPrev':
        return (
          <Svg {...common} fill={color}>
            <Path d="M18 5.5v13L8.5 12z" stroke="none" />
            <Line x1="6" y1="5.5" x2="6" y2="18.5" />
          </Svg>
        );
      case 'skipNext':
        return (
          <Svg {...common} fill={color}>
            <Path d="M6 5.5v13l9.5-6.5z" stroke="none" />
            <Line x1="18" y1="5.5" x2="18" y2="18.5" />
          </Svg>
        );
      case 'cc':
        return (
          <Svg {...common}>
            <Rect x="3" y="5.5" width="18" height="13" rx="2.5" />
            <Path d="M10.5 10.2a2.3 2.3 0 1 0 0 3.6" />
            <Path d="M17 10.2a2.3 2.3 0 1 0 0 3.6" />
          </Svg>
        );
      case 'speaker':
        return (
          <Svg {...common}>
            <Path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            <Path d="M15.5 9a4 4 0 0 1 0 6" />
            <Path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
          </Svg>
        );
      case 'refresh':
        return (
          <Svg {...common}>
            <Path d="M20 11a8 8 0 1 0-2.3 5.7" />
            <Polyline points="20 4 20 11 13 11" />
          </Svg>
        );
      case 'arrowUp':
        return (
          <Svg {...common}>
            <Path d="M12 19V5" />
            <Path d="M6 11l6-6 6 6" />
          </Svg>
        );
      case 'arrowDown':
        return (
          <Svg {...common}>
            <Path d="M12 5v14" />
            <Path d="M6 13l6 6 6-6" />
          </Svg>
        );
      case 'info':
        return (
          <Svg {...common}>
            <Circle cx="12" cy="12" r="9" />
            <Line x1="12" y1="11" x2="12" y2="16.5" />
            <Circle cx="12" cy="7.8" r="0.5" fill={color} />
          </Svg>
        );
      case 'mail':
        return (
          <Svg {...common}>
            <Rect x="3" y="5.5" width="18" height="13" rx="2" />
            <Path d="M3.5 6.5L12 13l8.5-6.5" />
          </Svg>
        );
      case 'doc':
        return (
          <Svg {...common}>
            <Path d="M6 3h8l4 4v14H6z" />
            <Path d="M14 3v4h4" />
            <Line x1="9" y1="12" x2="15" y2="12" />
            <Line x1="9" y1="16" x2="15" y2="16" />
          </Svg>
        );
      default:
        return null;
    }
  };

  return <View style={style}>{renderIcon()}</View>;
}
