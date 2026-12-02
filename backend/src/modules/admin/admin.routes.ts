import { Router } from 'express';
import { adminMiddleware, adminSseMiddleware } from './admin.middleware';
import * as adminController from './admin.controller';
import * as subController from './subscription.controller';
import { mediaUpload } from './utils/media.upload';
import * as catalogAdminController from '../catalog/catalog-admin.controller';
import { listAdminTransactions } from '../payments/payments.admin.controller';

const router = Router();

router.post('/auth/login', adminController.login);
router.get('/auth/verify', adminMiddleware, adminController.verify);
router.get('/dashboard', adminMiddleware, adminController.dashboard);
router.get('/providers/health', adminMiddleware, adminController.providersHealth);
router.get('/transactions', adminMiddleware, listAdminTransactions);
router.get('/logs', adminMiddleware, adminController.logs);
router.get('/dead-links', adminMiddleware, adminController.deadLinks);
router.post('/dead-links/appeal/:id', adminMiddleware, adminController.appealDeadLink);
router.post('/dead-links/rescrape/:id', adminMiddleware, adminController.rescrapeDeadLink);
router.put('/dead-links/:id', adminMiddleware, adminController.updateDeadLink);
router.get('/settings', adminMiddleware, adminController.getSettings);
router.put('/settings', adminMiddleware, adminController.updateSettings);
router.post('/scrape/trigger', adminMiddleware, adminController.triggerScrape);
router.post('/maintenance/run', adminMiddleware, adminController.runMaintenance);
router.post('/cron/start', adminMiddleware, adminController.cronStart);
router.post('/cron/stop', adminMiddleware, adminController.cronStop);
router.get('/cron/status', adminMiddleware, adminController.cronStatus);
router.post('/cron/run/:taskId', adminMiddleware, adminController.runTask);
router.get('/cron/processes', adminMiddleware, adminController.listProcesses);
router.post('/cron/kill/:pid', adminMiddleware, adminController.killProcess);
router.get('/cron/system', adminMiddleware, adminController.systemCron);
router.get('/tasks/running', adminMiddleware, adminController.runningTasks);
router.post('/tasks/stop/:name', adminMiddleware, adminController.stopTaskHandler);
router.post('/clear-cache', adminMiddleware, adminController.clearTmdbCache);
router.get('/logs/stream', adminSseMiddleware, adminController.logStream);
router.get('/collection', adminMiddleware, adminController.collection);
router.get('/collection/links', adminMiddleware, adminController.getConvertedLinks);
router.get('/scraper-state', adminMiddleware, adminController.scraperState);
router.get('/serie/:id', adminMiddleware, adminController.getSerie);
router.get('/movie/:id', adminMiddleware, adminController.getMovie);
router.get('/tmdb/stats', adminMiddleware, adminController.tmdbStats);
router.post('/tmdb/link', adminMiddleware, adminController.triggerTmdbLink);
router.post('/collection/link-tmdb', adminMiddleware, adminController.linkTmdb);
router.post('/series/fix-seasons', adminMiddleware, adminController.fixSeriesSeasons);

router.post('/uqload/upload/movies', adminMiddleware, adminController.uqloadUploadMovies);
router.post('/uqload/upload/series', adminMiddleware, adminController.uqloadUploadSeries);
router.post('/uqload/upload/movie/:id', adminMiddleware, adminController.uqloadUploadMovie);
router.post('/uqload/upload/serie/:id/episode/:index', adminMiddleware, adminController.uqloadUploadEpisode);
router.post('/uqload/stop', adminMiddleware, adminController.uqloadStop);
router.get('/uqload/status', adminMiddleware, adminController.uqloadStatus);
router.get('/uqload/pending', adminMiddleware, adminController.uqloadPending);
router.get('/uqload/pending-both', adminMiddleware, adminController.uqloadPendingBoth);
router.get('/uqload/files', adminMiddleware, adminController.uqloadFiles);
router.get('/uqload/file-info/:code', adminMiddleware, adminController.uqloadFileInfo);

router.get('/media/tmdb-search', adminMiddleware, adminController.tmdbSearch);
router.post('/media/manual', adminMiddleware, adminController.createManualMedia);
router.post('/media/manual/upload', adminMiddleware, mediaUpload.fields([
    { name: 'files', maxCount: 200 },
    { name: 'poster', maxCount: 1 },
    { name: 'backdrop', maxCount: 1 },
]), adminController.createManualMediaUpload);
router.get('/catalog/unmatched', adminMiddleware, catalogAdminController.listUnmatched);
router.post('/catalog/unmatched/:id/link', adminMiddleware, catalogAdminController.linkUnmatched);

// Scrapper distant proxy routes
router.get('/scrapper/{*path}', adminMiddleware, adminController.scrapperProxyGet);
router.post('/scrapper/{*path}', adminMiddleware, adminController.scrapperProxyPost);


// OpenOtaku session (cookie de navigateur pour /api/fs-watch)
router.get('/otaku/session', adminMiddleware, adminController.getOtakuSession);
router.put('/otaku/session', adminMiddleware, adminController.setOtakuSession);
router.post('/otaku/session/refresh', adminMiddleware, adminController.refreshOtakuSession);
router.delete('/otaku/session', adminMiddleware, adminController.clearOtakuSession);

// Subscription Plans
router.get('/subscriptions', adminMiddleware, subController.getPlans);
router.post('/subscriptions', adminMiddleware, subController.createPlan);
router.put('/subscriptions/:id', adminMiddleware, subController.updatePlan);
router.delete('/subscriptions/:id', adminMiddleware, subController.deletePlan);

// User Management & Subscriptions
router.get('/users', adminMiddleware, subController.getUsers);
router.put('/users/:id/subscription', adminMiddleware, subController.updateUserSubscription);

// Payment Proofs Admin Review
router.get('/payment-proofs', adminMiddleware, subController.getPaymentProofs);
router.put('/payment-proofs/:id/review', adminMiddleware, subController.reviewPaymentProof);

// Global Subscription State Management
router.get('/subscriptions/global-state', adminMiddleware, subController.getGlobalState);
router.post('/subscriptions/global-state', adminMiddleware, subController.setGlobalState);
router.get('/subscriptions/audit-history', adminMiddleware, subController.getAuditHistory);

export default router;
