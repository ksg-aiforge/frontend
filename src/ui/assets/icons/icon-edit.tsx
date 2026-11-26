export const IconEdit: React.FC<{
  className?: string;
  width?: number;
  height?: number;
  stroke?: number;
}> = ({ className, width = 24, height = 24, stroke }) => (
  <svg
    width={width}
    height={height}
    stroke={stroke?.toString()}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      fill-rule="evenodd"
      clip-rule="evenodd"
      d="M8.4143 21C8.81212 21 9.19365 20.842 9.47496 20.5607L19.75 10.2856C20.5504 9.48526 21 8.39972 21 7.26783C21 6.13593 20.5504 5.05039 19.75 4.25002C18.9496 3.44964 17.8641 3 16.7322 3C15.6003 3 14.5147 3.44965 13.7144 4.25002L3.43934 14.525C3.15804 14.8063 3 15.1879 3 15.5857V19.5C3 20.3284 3.67157 21 4.5 21H8.4143ZM13.3918 6.69387L4.5 15.5857V18V19.5H6H8.4143L17.3236 10.5907L13.3918 6.69387ZM14.4525 5.6332L18.3843 9.53L18.6893 9.22497C19.2084 8.70591 19.5 8.0019 19.5 7.26783C19.5 6.53375 19.2084 5.82975 18.6893 5.31068C18.1703 4.79161 17.4662 4.5 16.7322 4.5C15.9981 4.5 15.2941 4.79161 14.775 5.31068L14.4525 5.6332Z"
      fill="currentColor"
    />
  </svg>
);
