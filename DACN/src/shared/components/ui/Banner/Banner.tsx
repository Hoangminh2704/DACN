import React from "react";
import "./Banner.scss";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import { LeftArrow, RightArrow } from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext";
import banner1 from "@assets/image/banner.png";
import banner2 from "@assets/image/banner2.png";

const Banner: React.FC = () => {
  const { store } = useStore();

  // Use category banners from store or fallback to default images
  const banners = React.useMemo(() => {
    // If category banners exist in store, use them
    if (store?.categoryBanners && store.categoryBanners.length > 0) {
      return store.categoryBanners.map((banner, index) => ({
        id: banner.id || `cat-${index}`,
        image: banner.imageUrl,
        title: banner.header,
        header: banner.header,
        description: banner.content,
      }));
    }

    // Fallback to default banners if no custom banners
    return [
      {
        id: "default-1",
        image: banner1,
        title: "Tất cả",
        header: "Tất cả danh mục",
        description: "Xem tất cả sản phẩm",
      },
      {
        id: "default-2",
        image: banner2,
        title: "Khuyến mãi",
        header: "Ưu đãi đặc biệt",
        description: "Giảm giá hấp dẫn",
      },
    ];
  }, [store?.categoryBanners]);

  return (
    <div className="banner">
      <div className="banner__arrow-left">
        <LeftArrow className="banner__arrow-left-icon" />
      </div>
      <Swiper
        modules={[Navigation, Autoplay]}
        spaceBetween={16}
        slidesPerView={Math.min(banners.length, 4)}
        slidesPerGroup={1}
        loop={banners.length > 1}
        watchOverflow={true}
        className="BannerSwiper"
        navigation={{
          prevEl: ".banner__arrow-left",
          nextEl: ".banner__arrow-right",
        }}
        autoplay={{
          delay: 3000,
          disableOnInteraction: false,
        }}
      >
        {banners.map((banner) => (
          <SwiperSlide key={banner.id}>
            <div className="banner__content">
              <div className="banner__content-description">
                <div className="banner__content-description-header">
                  {banner.header}
                </div>
                <div className="banner__content-description-text">
                  {banner.description}
                </div>
              </div>
              <div className="banner__content-image">
                <img src={banner.image} alt={banner.title} />
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="banner__arrow-right">
        <RightArrow className="banner__arrow-right-icon" />
      </div>
    </div>
  );
};
export default Banner;
