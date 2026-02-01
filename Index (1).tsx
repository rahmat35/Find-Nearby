import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Header, BottomSheet } from '@/components/Header';
import { SearchBar } from '@/components/SearchBar';
import { CategoryFilter } from '@/components/CategoryBadge';
import { RadiusSelector } from '@/components/RadiusSelector';
import { ViewToggle } from '@/components/ViewToggle';
import { BusinessMap } from '@/components/BusinessMap';
import { BusinessList } from '@/components/BusinessList';
import { BusinessDetail } from '@/components/BusinessDetail';
import { LocationPermission } from '@/components/LocationPermission';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLocation } from '@/contexts/LocationContext';
import { useSearch } from '@/contexts/SearchContext';
import { getBusinessesNearby, searchBusinesses } from '@/data/mockBusinesses';
import { Business, CategoryType } from '@/types/business';
import { cn } from '@/lib/utils';

type ViewMode = 'map' | 'list';

const Index: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { location, isLoading: locationLoading, error: locationError, requestLocation } = useLocation();
  const { filters, setQuery, setCategory, setRadius } = useSearch();

  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showBusinessDetail, setShowBusinessDetail] = useState(false);

  // Get filtered businesses
  const businesses = useMemo(() => {
    if (!location) return [];

    let result = getBusinessesNearby(
      location.latitude,
      location.longitude,
      filters.radius,
      filters.category
    );

    // Apply text search
    if (filters.query) {
      result = searchBusinesses(result, filters.query, i18n.language as 'en' | 'ar');
    }

    // Filter by open status if enabled
    if (filters.openNow) {
      result = result.filter((b) => b.isOpen);
    }

    return result;
  }, [location, filters, i18n.language]);

  const handleBusinessSelect = (business: Business) => {
    setSelectedBusiness(business);
    setShowBusinessDetail(true);
  };

  const handleCloseDetail = () => {
    setShowBusinessDetail(false);
    setSelectedBusiness(null);
  };

  // Show location permission if no location
  if (!location && !locationLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header showSettings={false} />
        <div className="flex-1 flex items-center justify-center">
          <LocationPermission
            isLoading={locationLoading}
            error={locationError}
            onRequestLocation={requestLocation}
          />
        </div>
      </div>
    );
  }

  // Show loading state
  if (locationLoading && !location) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header showSettings={false} />
        <div className="flex-1 flex items-center justify-center">
          <LocationPermission
            isLoading={true}
            error={null}
            onRequestLocation={requestLocation}
          />
        </div>
      </div>
    );
  }

  // Show business detail
  if (showBusinessDetail && selectedBusiness) {
    return <BusinessDetail business={selectedBusiness} onBack={handleCloseDetail} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <Header onSettingsClick={() => setShowSettings(true)} />

      {/* Search and Filters */}
      <div className="px-4 py-3 space-y-3 bg-card border-b border-border">
        {/* Search Bar */}
        <SearchBar
          value={filters.query}
          onChange={setQuery}
          placeholder={t('common.searchPlaceholder')}
        />

        {/* Radius and View Toggle Row */}
        <div className="flex items-center justify-between gap-4">
          <RadiusSelector value={filters.radius} onChange={setRadius} />
          <ViewToggle mode={viewMode} onToggle={setViewMode} />
        </div>

        {/* Category Filter */}
        <CategoryFilter
          selected={filters.category}
          onSelect={setCategory}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 relative">
        {viewMode === 'map' ? (
          <BusinessMap
            businesses={businesses}
            userLocation={location}
            radiusKm={filters.radius}
            selectedBusinessId={selectedBusiness?.id}
            onBusinessSelect={handleBusinessSelect}
            className="absolute inset-0"
          />
        ) : (
          <div className="h-full overflow-y-auto p-4">
            <p className="text-sm text-muted-foreground mb-3">
              {businesses.length} {t('common.nearby')}
            </p>
            <BusinessList
              businesses={businesses}
              selectedBusinessId={selectedBusiness?.id}
              onBusinessSelect={handleBusinessSelect}
            />
          </div>
        )}
      </div>

      {/* Settings Bottom Sheet */}
      <BottomSheet
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title={t('settings.title')}
      >
        <div className="space-y-6">
          {/* Language */}
          <div>
            <h3 className="font-medium mb-3">{t('settings.languagePreference')}</h3>
            <LanguageSwitcher variant="dropdown" />
          </div>

          {/* Radius */}
          <div>
            <h3 className="font-medium mb-3">{t('settings.searchRadius')}</h3>
            <RadiusSelector value={filters.radius} onChange={setRadius} />
          </div>

          {/* App Info */}
          <div className="pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground text-center">
              {t('settings.version')} 1.0.0
            </p>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};

export default Index;
