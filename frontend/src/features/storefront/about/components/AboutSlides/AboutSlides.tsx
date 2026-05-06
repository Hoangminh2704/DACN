import React from "react";
import "./AboutSlides.scss";
import AboutSlide from "@assets/image/AboutSlide.png";
import AboutSlide2 from "@assets/image/AboutSlide2.png";
import AboutSlide3 from "@assets/image/AboutSlide3.png";
import { useStore } from "@shared/contexts/StoreContext";

const AboutSlides: React.FC = () => {
  const { store } = useStore();

  // Default values
  const defaultDescription =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquet magna nibh nunc neque aliquam ullamcorper. Ut consequat pellentesque feugiat fringilla libero diam natoque.";

  const defaultSlides = [
    { image: AboutSlide2, title: "VinHomes", subtitle: "Smart Home" },
    { image: AboutSlide, title: "VinHomes", subtitle: "Smart Home" },
    { image: AboutSlide3, title: "VinHomes", subtitle: "Smart Home" },
  ];

  // Get dynamic data from store or use defaults
  const slidesDescription = store?.introSlidesDescription || defaultDescription;
  const slidesItems =
    store?.introSlides && store.introSlides.length > 0
      ? store.introSlides
      : defaultSlides;

  // Helper to get image src (handle URL or fallback to default)
  const getImageSrc = (image: string | undefined, fallback: string) => {
    if (!image || image.trim() === "") return fallback;
    return image;
  };

  return (
    <div className="aboutSlides">
      <div className="aboutSlides__title">
        <div className="aboutSlides__title-header">Sản phẩm của chúng tôi</div>
        <div className="aboutSlides__title-content">{slidesDescription}</div>
      </div>
      <div className="aboutSlides__content">
        <div className="aboutSlides__content-slides">
          {slidesItems.map((item, index) => (
            <div
              key={index}
              className={`aboutSlides__content-slides-item ${
                index === 1 ? "active" : ""
              }`}
            >
              <div className="aboutSlides__content-slides-item-image">
                <img
                  src={getImageSrc(
                    item.image,
                    defaultSlides[index]?.image || AboutSlide
                  )}
                  alt={`Slide ${index + 1}`}
                />
              </div>
              <div className="aboutSlides__content-slides-item-title">
                <div className="aboutSlides__content-slides-item-title-header">
                  {item.title || "VinHomes"}
                </div>
                <div className="aboutSlides__content-slides-item-title-content">
                  {item.subtitle || "Smart Home"}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="aboutSlides__content-pagination"></div>
      </div>
    </div>
  );
};

export default AboutSlides;
