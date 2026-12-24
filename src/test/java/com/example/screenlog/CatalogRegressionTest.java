package com.example.screenlog;

import com.example.screenlog.domain.model.MediaTitle;
import com.example.screenlog.repository.InMemoryMediaTitleRepository;
import com.example.screenlog.repository.InMemoryWatchlistRepository;
import com.example.screenlog.service.CatalogService;
import com.example.screenlog.service.FeaturedTitlesService;
import com.example.screenlog.service.WatchlistService;
import com.example.screenlog.web.controller.CatalogController;
import com.example.screenlog.web.controller.CatalogMetricsController;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.ui.ExtendedModelMap;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CatalogRegressionTest {
    private final InMemoryMediaTitleRepository titles = new InMemoryMediaTitleRepository();

    @Test
    void filteredCatalogAndMetricsStillReportTheFullCollectionSize() {
        var catalog = new CatalogService(titles);
        var watchlist = new WatchlistService(new InMemoryWatchlistRepository(), titles);
        var controller = new CatalogController(catalog, watchlist);
        var model = new ExtendedModelMap();

        controller.catalog("Arrival", "", new MockHttpSession(), model);

        assertEquals(List.of(catalog.getTitle("arrival")), model.get("titles"));
        assertEquals(14, model.get("catalogSize"));
        assertEquals(14, new CatalogMetricsController(catalog).catalogSize());
    }

    @Test
    void featuredTitlesAreStillTheFirstThreeInAlphabeticalOrder() {
        var featured = new FeaturedTitlesService(titles);
        assertEquals(List.of("Arrival", "Breaking Bad", "Dark"),
                featured.getFeaturedTitles().stream().map(MediaTitle::title).toList());
    }
}
