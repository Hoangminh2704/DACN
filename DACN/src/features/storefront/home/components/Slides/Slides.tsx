import React from "react";
import "./Slides.scss";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import { useStore } from "@shared/contexts/StoreContext";

const Slides: React.FC = () => {
  const { store } = useStore();

  // Use heroBanners from store or fallback to default
  const slides =
    store?.heroBanners && store.heroBanners.length > 0
      ? store.heroBanners.map((url, index) => ({
          id: index + 1,
          imageUrl: url,
          title: "Smart home makes everyday life easier",
          discount: 40,
        }))
      : [
          {
            id: 1,
            imageUrl: null,
            title: "Smart home makes everyday life easier",
            discount: 40,
          },
          {
            id: 2,
            imageUrl: null,
            title: "Smart home makes everyday life easier",
            discount: 40,
          },
          {
            id: 3,
            imageUrl: null,
            title: "Smart home makes everyday life easier",
            discount: 40,
          },
        ];

  return (
    <div className="slides">
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        spaceBetween={20}
        navigation={true}
        slidesPerView={1}
        pagination={{
          clickable: true,
        }}
        loop={true}
        speed={600}
        autoplay={{
          delay: 4000,
          disableOnInteraction: false,
        }}
        className="mySwiper"
      >
        {slides.map((slideItem) => (
          <SwiperSlide key={slideItem.id}>
            {slideItem.imageUrl && (
              <div className="slides__image">
                <img
                  src={slideItem.imageUrl}
                  alt={`Hero slide ${slideItem.id}`}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    position: "absolute",
                    top: 0,
                    left: 0,
                    zIndex: 0,
                  }}
                />
              </div>
            )}
            <div className="slides__content">
              <div className="slides__content-title">
                <span>{slideItem.title}</span>
              </div>
              <div className="slides__content-discount">
                <span>
                  UP TO <br />
                  <span className="slides__content-discount-amount">
                    {slideItem.discount}
                    <span className="slides__content-discount-percentage">
                      %
                    </span>{" "}
                    <span className="slides__content-discount-off">OFF</span>
                  </span>
                </span>
              </div>
              <button title="Tìm hiểu thêm" className="slides__content-button">
                Tìm hiểu thêm
              </button>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};
export default Slides;
