"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sha256 = exports.plugin = exports.details = void 0;
var crypto_1 = require("crypto");
var fs_1 = require("fs");
var path_1 = __importDefault(require("path"));
/* eslint no-plusplus: ["error", { "allowForLoopAfterthoughts": true }] */
var details = function () { return ({
    name: 'Replace Original File',
    description: "\n  This plugin will replace the original file with the new file. It should be used in the last stages of the flow.\n  It is important to remember that the original file will be replaced and therefore will be lost.\n  ",
    style: { borderColor: 'green' },
    tags: '',
    isStartPlugin: false,
    pType: '',
    requiresVersion: '2.11.01',
    sidebarPosition: -1,
    icon: 'faArrowRight',
    inputs: [],
    outputs: [{ number: 1, tooltip: 'Continue to next plugin' }],
}); };
exports.details = details;
var sha256 = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        return [2 /*return*/, new Promise(function (resolve, reject) {
                var hash = (0, crypto_1.createHash)('sha256');
                var input = (0, fs_1.createReadStream)(filePath);
                input.on('error', reject);
                input.on('data', function (chunk) { return hash.update(chunk); });
                input.on('end', function () { return resolve(hash.digest('hex')); });
            })];
    });
}); };
exports.sha256 = sha256;
var isMissing = function (error) { return (typeof error === 'object' && error !== null && error.code === 'ENOENT'); };
var errorCode = function (error) { return (typeof error === 'object' && error !== null ? error.code : undefined); };
var refuse = function (message) {
    throw new Error("RECOVERY_REQUIRED: ".concat(message));
};
var assertRegularFile = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    var stat;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, fs_1.promises.lstat(filePath)];
            case 1:
                stat = _a.sent();
                if (!stat.isFile() || stat.isSymbolicLink())
                    refuse("expected regular file at ".concat(filePath));
                return [2 /*return*/];
        }
    });
}); };
var assertAbsent = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    var error_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, fs_1.promises.lstat(filePath)];
            case 1:
                _a.sent();
                refuse("refusing occupied path ".concat(filePath));
                return [3 /*break*/, 3];
            case 2:
                error_1 = _a.sent();
                if (!isMissing(error_1))
                    throw error_1;
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); };
// True when the two paths differ only in the ASCII case of the extension.
var differsOnlyInExtensionCase = function (sourcePath, destinationPath) {
    var sourceExtension = path_1.default.extname(sourcePath);
    var destinationExtension = path_1.default.extname(destinationPath);
    return sourcePath !== destinationPath
        && /^\.[A-Za-z0-9]+$/.test(sourceExtension)
        && sourceExtension.toLowerCase() === destinationExtension.toLowerCase()
        && sourcePath.slice(0, -sourceExtension.length) === destinationPath.slice(0, -destinationExtension.length);
};
// The identity and link count of the one regular file that both spellings resolve to, provided the
// directory records `recordedPath` and not `aliasPath` (a case-insensitive volume); else undefined.
var soleCaseAlias = function (recordedPath, aliasPath) { return __awaiter(void 0, void 0, void 0, function () {
    var stats, _a, error_2, _b, recorded, alias, names;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _c.trys.push([0, 3, , 4]);
                return [4 /*yield*/, fs_1.promises.lstat(recordedPath, { bigint: true })];
            case 1:
                _a = [
                    _c.sent()
                ];
                return [4 /*yield*/, fs_1.promises.lstat(aliasPath, { bigint: true })];
            case 2:
                stats = _a.concat([
                    _c.sent()
                ]);
                return [3 /*break*/, 4];
            case 3:
                error_2 = _c.sent();
                if (isMissing(error_2))
                    return [2 /*return*/, undefined];
                throw error_2;
            case 4:
                _b = stats.map(function (stat) { return (stat.isFile() ? "".concat(stat.dev, ":").concat(stat.ino, ":").concat(stat.size, ":").concat(stat.mtimeNs) : undefined); }), recorded = _b[0], alias = _b[1];
                if (recorded === undefined || recorded !== alias)
                    return [2 /*return*/, undefined];
                return [4 /*yield*/, fs_1.promises.readdir(path_1.default.dirname(recordedPath))];
            case 5:
                names = _c.sent();
                if (!names.includes(path_1.default.basename(recordedPath)) || names.includes(path_1.default.basename(aliasPath)))
                    return [2 /*return*/, undefined];
                return [2 /*return*/, { identity: recorded, links: Number(stats[0].nlink) }];
        }
    });
}); };
var assertJournalTarget = function (journalPath) { return __awaiter(void 0, void 0, void 0, function () {
    var error_3;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, fs_1.promises.lstat(journalPath)];
            case 1:
                _a.sent();
                refuse("plugin journal path already occupied at ".concat(journalPath));
                return [3 /*break*/, 3];
            case 2:
                error_3 = _a.sent();
                if (!isMissing(error_3))
                    throw error_3;
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    });
}); };
var copyExclusive = function (sourcePath, destinationPath) { return __awaiter(void 0, void 0, void 0, function () {
    var destination;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, fs_1.promises.copyFile(sourcePath, destinationPath, fs_1.constants.COPYFILE_EXCL)];
            case 1:
                _a.sent();
                return [4 /*yield*/, fs_1.promises.open(destinationPath, 'r')];
            case 2:
                destination = _a.sent();
                _a.label = 3;
            case 3:
                _a.trys.push([3, , 5, 7]);
                return [4 /*yield*/, destination.sync()];
            case 4:
                _a.sent();
                return [3 /*break*/, 7];
            case 5: return [4 /*yield*/, destination.close()];
            case 6:
                _a.sent();
                return [7 /*endfinally*/];
            case 7: return [2 /*return*/];
        }
    });
}); };
var stageExclusive = function (sourcePath, stagePath) { return __awaiter(void 0, void 0, void 0, function () {
    var error_4;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 5]);
                return [4 /*yield*/, fs_1.promises.link(sourcePath, stagePath)];
            case 1:
                _a.sent();
                return [3 /*break*/, 5];
            case 2:
                error_4 = _a.sent();
                if (!(errorCode(error_4) === 'EXDEV')) return [3 /*break*/, 4];
                return [4 /*yield*/, copyExclusive(sourcePath, stagePath)];
            case 3:
                _a.sent();
                return [2 /*return*/];
            case 4: throw error_4;
            case 5: return [2 /*return*/];
        }
    });
}); };
var writeJournal = function (journalPath, journal) { return __awaiter(void 0, void 0, void 0, function () {
    var directory, temporary, file, parent, error_5;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                directory = path_1.default.dirname(journalPath);
                temporary = path_1.default.join(directory, ".".concat(path_1.default.basename(journalPath), ".").concat((0, crypto_1.randomBytes)(8).toString('hex')));
                return [4 /*yield*/, fs_1.promises.open(temporary, 'wx', 384)];
            case 1:
                file = _b.sent();
                _b.label = 2;
            case 2:
                _b.trys.push([2, , 5, 7]);
                return [4 /*yield*/, file.writeFile("".concat(JSON.stringify(journal), "\n"), 'utf8')];
            case 3:
                _b.sent();
                return [4 /*yield*/, file.sync()];
            case 4:
                _b.sent();
                return [3 /*break*/, 7];
            case 5: return [4 /*yield*/, file.close()];
            case 6:
                _b.sent();
                return [7 /*endfinally*/];
            case 7: return [4 /*yield*/, fs_1.promises.rename(temporary, journalPath)];
            case 8:
                _b.sent();
                return [4 /*yield*/, fs_1.promises.open(directory, 'r')];
            case 9:
                parent = _b.sent();
                _b.label = 10;
            case 10:
                _b.trys.push([10, 12, 13, 15]);
                return [4 /*yield*/, parent.sync()];
            case 11:
                _b.sent();
                return [3 /*break*/, 15];
            case 12:
                error_5 = _b.sent();
                if (!['EINVAL', 'ENOTSUP'].includes((_a = errorCode(error_5)) !== null && _a !== void 0 ? _a : ''))
                    throw error_5;
                return [3 /*break*/, 15];
            case 13: return [4 /*yield*/, parent.close()];
            case 14:
                _b.sent();
                return [7 /*endfinally*/];
            case 15: return [2 /*return*/];
        }
    });
}); };
var appendJournal = function (journalPath, journal, action) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                journal.actions.push(__assign(__assign({}, action), { at: new Date().toISOString() }));
                return [4 /*yield*/, writeJournal(journalPath, journal)];
            case 1:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); };
var ownershipFrom = function (args) {
    var raw = args.variables.user.replaceOwnership;
    if (!raw)
        return undefined;
    var parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch (_a) {
        refuse('replaceOwnership is not JSON');
    }
    var value = parsed;
    if (value.schema !== 'tdarr/file-replacement/v1'
        || typeof value.sourcePath !== 'string'
        || typeof value.sourceSha256 !== 'string'
        || typeof value.workingPath !== 'string'
        || typeof value.workingSha256 !== 'string'
        || typeof value.destinationPath !== 'string'
        || typeof value.scratchDir !== 'string'
        || typeof value.journalPath !== 'string'
        || value.retainOriginal !== true) {
        refuse('replaceOwnership is incomplete or unsafe');
    }
    return value;
};
var IDENTITY_PATTERN = /^\d+:\d+:\d+:\d+$/;
var SHA256_PATTERN = /^[0-9a-f]{64}$/;
var identityOf = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    var stat;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, fs_1.promises.stat(filePath, { bigint: true })];
            case 1:
                stat = _a.sent();
                return [2 /*return*/, "".concat(stat.dev, ":").concat(stat.ino, ":").concat(stat.size, ":").concat(stat.mtimeNs)];
        }
    });
}); };
var exists = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        return [2 /*return*/, fs_1.promises.lstat(filePath).then(function () { return true; }).catch(function (error) {
                if (isMissing(error))
                    return false;
                throw error;
            })];
    });
}); };
// Hash a file only if its identity is stable across the read (and equals the expectation, if given).
var hashStable = function (filePath, expectedIdentity) { return __awaiter(void 0, void 0, void 0, function () {
    var before, hash;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, identityOf(filePath)];
            case 1:
                before = _a.sent();
                if (expectedIdentity !== undefined && before !== expectedIdentity)
                    refuse("identity drift at ".concat(filePath));
                return [4 /*yield*/, sha256(filePath)];
            case 2:
                hash = _a.sent();
                return [4 /*yield*/, identityOf(filePath)];
            case 3:
                if ((_a.sent()) !== before)
                    refuse("file changed while hashing ".concat(filePath));
                return [2 /*return*/, hash];
        }
    });
}); };
var preconditionsFrom = function (args) {
    var raw = args.variables.user.replacePreconditions;
    if (raw === undefined)
        return undefined;
    var parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch (_a) {
        refuse('replacePreconditions is not JSON');
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        refuse('replacePreconditions is not an object');
    }
    var value = parsed;
    var paths = [value.sourcePath, value.workingPath, value.destinationPath];
    if (value.schema !== 'tdarr/file-replacement-preconditions/v1'
        || paths.some(function (item) { return typeof item !== 'string' || !path_1.default.isAbsolute(item) || path_1.default.normalize(item) !== item; })
        || typeof value.sourceIdentity !== 'string' || !IDENTITY_PATTERN.test(value.sourceIdentity)
        || typeof value.sourceSha256 !== 'string' || !SHA256_PATTERN.test(value.sourceSha256)
        || typeof value.workingSha256 !== 'string' || !SHA256_PATTERN.test(value.workingSha256)) {
        refuse('replacePreconditions is incomplete or unsafe');
    }
    return value;
};
var assertNoSymlinkParent = function (filePath) { return __awaiter(void 0, void 0, void 0, function () {
    var directory;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                directory = path_1.default.dirname(filePath);
                return [4 /*yield*/, fs_1.promises.realpath(directory)];
            case 1:
                if ((_a.sent()) !== directory)
                    refuse("symlinked or non-canonical parent for ".concat(filePath));
                return [2 /*return*/];
        }
    });
}); };
var checkPreconditionContext = function (args, value) { return __awaiter(void 0, void 0, void 0, function () {
    var expected;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                if (value.sourcePath === value.workingPath)
                    refuse('source and working path alias');
                if (value.sourcePath !== args.originalLibraryFile._id || value.workingPath !== args.inputFileObj._id) {
                    refuse('replacePreconditions do not match the plugin input files');
                }
                expected = path_1.default.join(path_1.default.dirname(value.sourcePath), "".concat(path_1.default.basename(value.sourcePath, path_1.default.extname(value.sourcePath))).concat(path_1.default.extname(value.workingPath)));
                if (value.destinationPath !== expected)
                    refuse('destination must be the source stem with the working extension');
                return [4 /*yield*/, assertNoSymlinkParent(value.sourcePath)];
            case 1:
                _a.sent();
                return [4 /*yield*/, assertNoSymlinkParent(value.workingPath)];
            case 2:
                _a.sent();
                return [4 /*yield*/, exists(value.sourcePath)];
            case 3:
                if (!(_a.sent()))
                    refuse("guarded original is missing at ".concat(value.sourcePath));
                return [4 /*yield*/, assertRegularFile(value.sourcePath)];
            case 4:
                _a.sent();
                return [4 /*yield*/, assertRegularFile(value.workingPath)];
            case 5:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); };
var privateDirectory = function (sourcePath, ownership) { return __awaiter(void 0, void 0, void 0, function () {
    var parent, privatePath, error_6, stat;
    var _a;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                parent = path_1.default.dirname(sourcePath);
                privatePath = (_a = ownership === null || ownership === void 0 ? void 0 : ownership.scratchDir) !== null && _a !== void 0 ? _a : path_1.default.join(parent, ".mmh-".concat((0, crypto_1.randomBytes)(16).toString('hex'), ".partial"));
                if (path_1.default.dirname(privatePath) !== parent || !/^\.mmh-[A-Za-z0-9_-]+\.partial$/.test(path_1.default.basename(privatePath))) {
                    refuse("unsafe private directory ".concat(privatePath));
                }
                _b.label = 1;
            case 1:
                _b.trys.push([1, 3, , 4]);
                return [4 /*yield*/, fs_1.promises.mkdir(privatePath, { mode: 448 })];
            case 2:
                _b.sent();
                return [3 /*break*/, 4];
            case 3:
                error_6 = _b.sent();
                if (errorCode(error_6) === 'EEXIST')
                    refuse("private directory already occupied at ".concat(privatePath));
                throw error_6;
            case 4: return [4 /*yield*/, fs_1.promises.lstat(privatePath)];
            case 5:
                stat = _b.sent();
                if (!stat.isDirectory() || stat.isSymbolicLink()
                    || (process.platform !== 'win32' && (stat.mode & 63) !== 0)) {
                    refuse("unsafe private directory ".concat(privatePath));
                }
                return [2 /*return*/, privatePath];
        }
    });
}); };
var restoreNoClobber = function (asidePath, sourcePath, sourceHash, journalPath, journal, operation) { return __awaiter(void 0, void 0, void 0, function () {
    var error_7;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, appendJournal(journalPath, journal, {
                    operation: operation,
                    sourcePath: asidePath, destinationPath: sourcePath, expectedHash: sourceHash, state: 'intent',
                })];
            case 1:
                _a.sent();
                _a.label = 2;
            case 2:
                _a.trys.push([2, 4, , 6]);
                return [4 /*yield*/, fs_1.promises.link(asidePath, sourcePath)];
            case 3:
                _a.sent();
                return [3 /*break*/, 6];
            case 4:
                error_7 = _a.sent();
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: operation,
                        destinationPath: sourcePath, state: errorCode(error_7) === 'EEXIST' ? 'occupied' : 'failed', error: String(error_7),
                    })];
            case 5:
                _a.sent();
                return [2 /*return*/, false];
            case 6: return [4 /*yield*/, sha256(sourcePath)];
            case 7:
                if (!((_a.sent()) !== sourceHash)) return [3 /*break*/, 9];
                return [4 /*yield*/, appendJournal(journalPath, journal, { operation: operation, destinationPath: sourcePath, state: 'hash-mismatch' })];
            case 8:
                _a.sent();
                return [2 /*return*/, false];
            case 9: return [4 /*yield*/, fs_1.promises.unlink(asidePath)];
            case 10:
                _a.sent();
                return [4 /*yield*/, appendJournal(journalPath, journal, { operation: operation, destinationPath: sourcePath, state: 'complete' })];
            case 11:
                _a.sent();
                return [2 /*return*/, true];
        }
    });
}); };
var recoveryConflict = function (args, journalPath, journal, detail, message) { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, appendJournal(journalPath, journal, __assign({ operation: 'recovery-required' }, detail))];
            case 1:
                _a.sent();
                args.jobLog("RECOVERY_REQUIRED: ".concat(message));
                return [2 /*return*/, refuse(message)];
        }
    });
}); };
var safeReplace = function (args, ownership, preconditions) { return __awaiter(void 0, void 0, void 0, function () {
    var guarded, sourcePath, workingPath, extension, destinationPath, originalExists, sourceHash, _a, _b, workingHash, _c, _d, _e, _f, caseAlias, _g, privatePath, stagePath, asidePath, journalPath, journal, _h, movedHash, movedIdentityBad, _j, restored, _k, error_8, restored, published, _l, _m, destinationChanged, _o, _p, _q, _r;
    var _s;
    var _t, _u, _v, _w, _x, _y, _z, _0, _1, _2;
    return __generator(this, function (_3) {
        switch (_3.label) {
            case 0:
                guarded = ownership !== null && ownership !== void 0 ? ownership : preconditions;
                sourcePath = (_t = guarded === null || guarded === void 0 ? void 0 : guarded.sourcePath) !== null && _t !== void 0 ? _t : args.originalLibraryFile._id;
                workingPath = (_u = guarded === null || guarded === void 0 ? void 0 : guarded.workingPath) !== null && _u !== void 0 ? _u : args.inputFileObj._id;
                extension = path_1.default.extname(args.inputFileObj._id);
                destinationPath = (_v = guarded === null || guarded === void 0 ? void 0 : guarded.destinationPath) !== null && _v !== void 0 ? _v : path_1.default.join(path_1.default.dirname(sourcePath), "".concat(path_1.default.basename(args.inputFileObj._id, extension)).concat(extension));
                if (!preconditions) return [3 /*break*/, 2];
                return [4 /*yield*/, checkPreconditionContext(args, preconditions)];
            case 1:
                _3.sent();
                _3.label = 2;
            case 2: return [4 /*yield*/, exists(sourcePath)];
            case 3:
                originalExists = _3.sent();
                if (path_1.default.dirname(destinationPath) !== path_1.default.dirname(sourcePath))
                    refuse('destination must be a sibling of the original');
                if (guarded && !originalExists)
                    refuse("guarded original is missing at ".concat(sourcePath));
                if (!originalExists) return [3 /*break*/, 5];
                return [4 /*yield*/, assertRegularFile(sourcePath)];
            case 4:
                _3.sent();
                _3.label = 5;
            case 5: return [4 /*yield*/, assertRegularFile(workingPath)];
            case 6:
                _3.sent();
                if (!originalExists) return [3 /*break*/, 10];
                if (!((_x = (_w = ownership === null || ownership === void 0 ? void 0 : ownership.sourceSha256) !== null && _w !== void 0 ? _w : preconditions === null || preconditions === void 0 ? void 0 : preconditions.sourceSha256) !== null && _x !== void 0)) return [3 /*break*/, 7];
                _b = _x;
                return [3 /*break*/, 9];
            case 7: return [4 /*yield*/, sha256(sourcePath)];
            case 8:
                _b = _3.sent();
                _3.label = 9;
            case 9:
                _a = (_b);
                return [3 /*break*/, 11];
            case 10:
                _a = undefined;
                _3.label = 11;
            case 11:
                sourceHash = _a;
                if (!((_z = (_y = ownership === null || ownership === void 0 ? void 0 : ownership.workingSha256) !== null && _y !== void 0 ? _y : preconditions === null || preconditions === void 0 ? void 0 : preconditions.workingSha256) !== null && _z !== void 0)) return [3 /*break*/, 12];
                _c = _z;
                return [3 /*break*/, 14];
            case 12: return [4 /*yield*/, sha256(workingPath)];
            case 13:
                _c = _3.sent();
                _3.label = 14;
            case 14:
                workingHash = _c;
                if (!preconditions) return [3 /*break*/, 18];
                return [4 /*yield*/, hashStable(sourcePath, preconditions.sourceIdentity)];
            case 15:
                _d = (_3.sent()) !== sourceHash;
                if (_d) return [3 /*break*/, 17];
                return [4 /*yield*/, hashStable(workingPath)];
            case 16:
                _d = (_3.sent()) !== workingHash;
                _3.label = 17;
            case 17:
                if (_d) {
                    refuse('source or working file drifted before staging');
                }
                return [3 /*break*/, 23];
            case 18:
                _f = sourceHash;
                if (!_f) return [3 /*break*/, 20];
                return [4 /*yield*/, sha256(sourcePath)];
            case 19:
                _f = (_3.sent()) !== sourceHash;
                _3.label = 20;
            case 20:
                _e = (_f);
                if (_e) return [3 /*break*/, 22];
                return [4 /*yield*/, sha256(workingPath)];
            case 21:
                _e = (_3.sent()) !== workingHash;
                _3.label = 22;
            case 22:
                if (_e) {
                    refuse('source or working file drifted before staging');
                }
                _3.label = 23;
            case 23:
                _g = preconditions !== undefined
                    && differsOnlyInExtensionCase(sourcePath, destinationPath);
                if (!_g) return [3 /*break*/, 25];
                return [4 /*yield*/, soleCaseAlias(sourcePath, destinationPath)];
            case 24:
                _g = ((_0 = (_3.sent())) === null || _0 === void 0 ? void 0 : _0.links) === 1;
                _3.label = 25;
            case 25:
                caseAlias = _g;
                if (!(destinationPath !== sourcePath && !caseAlias)) return [3 /*break*/, 27];
                return [4 /*yield*/, assertAbsent(destinationPath)];
            case 26:
                _3.sent();
                _3.label = 27;
            case 27:
                if (!ownership) return [3 /*break*/, 29];
                return [4 /*yield*/, assertJournalTarget(ownership.journalPath)];
            case 28:
                _3.sent();
                _3.label = 29;
            case 29: return [4 /*yield*/, privateDirectory(sourcePath, ownership)];
            case 30:
                privatePath = _3.sent();
                stagePath = path_1.default.join(privatePath, 'stage');
                asidePath = path_1.default.join(privatePath, 'original');
                journalPath = (_1 = ownership === null || ownership === void 0 ? void 0 : ownership.journalPath) !== null && _1 !== void 0 ? _1 : path_1.default.join(privatePath, 'replacement.json');
                journal = { schema: 'tdarr/file-replacement-journal/v1', actions: [] };
                if (preconditions) {
                    // Locate-before-mutate: the journal path is recorded before the first source mutation.
                    args.variables.user.replaceJournal = journalPath;
                    args.jobLog("MMH_REPLACEMENT_CONTEXT ".concat(JSON.stringify({
                        schema: 'tdarr/file-replacement-context/v1',
                        sourcePath: sourcePath,
                        sourceIdentity: preconditions.sourceIdentity,
                        sourceSha256: preconditions.sourceSha256,
                        workingPath: workingPath,
                        workingSha256: preconditions.workingSha256,
                        destinationPath: destinationPath,
                        journalPath: journalPath,
                    })));
                }
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: 'stage', sourcePath: workingPath, destinationPath: stagePath, expectedHash: workingHash, state: 'intent',
                    })];
            case 31:
                _3.sent();
                return [4 /*yield*/, stageExclusive(workingPath, stagePath)];
            case 32:
                _3.sent();
                return [4 /*yield*/, sha256(stagePath)];
            case 33:
                if ((_3.sent()) !== workingHash)
                    refuse('staged output hash mismatch');
                return [4 /*yield*/, appendJournal(journalPath, journal, { operation: 'stage', destinationPath: stagePath, state: 'complete' })];
            case 34:
                _3.sent();
                if (!sourceHash) return [3 /*break*/, 46];
                _h = preconditions;
                if (!_h) return [3 /*break*/, 36];
                return [4 /*yield*/, identityOf(sourcePath)];
            case 35:
                _h = (_3.sent()) !== preconditions.sourceIdentity;
                _3.label = 36;
            case 36:
                if (_h) {
                    refuse('source identity changed before it was moved aside');
                }
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: 'aside',
                        sourcePath: sourcePath,
                        destinationPath: asidePath, expectedHash: sourceHash, state: 'intent',
                    })];
            case 37:
                _3.sent();
                return [4 /*yield*/, fs_1.promises.rename(sourcePath, asidePath)];
            case 38:
                _3.sent();
                return [4 /*yield*/, sha256(asidePath)];
            case 39:
                movedHash = _3.sent();
                _j = preconditions !== undefined;
                if (!_j) return [3 /*break*/, 41];
                return [4 /*yield*/, identityOf(asidePath)];
            case 40:
                _j = (_3.sent()) !== preconditions.sourceIdentity;
                _3.label = 41;
            case 41:
                movedIdentityBad = _j;
                if (!(movedHash !== sourceHash || movedIdentityBad)) return [3 /*break*/, 44];
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: 'aside', destinationPath: asidePath, actualHash: movedHash, state: 'unexpected',
                    })];
            case 42:
                _3.sent();
                return [4 /*yield*/, restoreNoClobber(asidePath, sourcePath, movedHash, journalPath, journal, 'restore')];
            case 43:
                restored = _3.sent();
                if (!restored)
                    args.jobLog("RECOVERY_REQUIRED: unexpected bytes preserved at ".concat(asidePath));
                refuse("unexpected bytes moved aside to ".concat(asidePath));
                _3.label = 44;
            case 44: return [4 /*yield*/, appendJournal(journalPath, journal, { operation: 'aside', destinationPath: asidePath, state: 'complete' })];
            case 45:
                _3.sent();
                _3.label = 46;
            case 46:
                _k = preconditions && sourcePath !== destinationPath;
                if (!_k) return [3 /*break*/, 48];
                return [4 /*yield*/, exists(sourcePath)];
            case 47:
                _k = (_3.sent());
                _3.label = 48;
            case 48:
                if (!_k) return [3 /*break*/, 50];
                return [4 /*yield*/, recoveryConflict(args, journalPath, journal, {
                        sourcePath: sourcePath,
                        destinationPath: destinationPath,
                        asidePath: asidePath,
                        state: 'late-original-arrival',
                    }, "late arrival at ".concat(sourcePath, "; original preserved at ").concat(asidePath))];
            case 49:
                _3.sent();
                _3.label = 50;
            case 50: return [4 /*yield*/, appendJournal(journalPath, journal, {
                    operation: 'publish', sourcePath: stagePath,
                    destinationPath: destinationPath,
                    expectedHash: workingHash, state: 'intent',
                })];
            case 51:
                _3.sent();
                _3.label = 52;
            case 52:
                _3.trys.push([52, 54, , 59]);
                return [4 /*yield*/, fs_1.promises.link(stagePath, destinationPath)];
            case 53:
                _3.sent();
                return [3 /*break*/, 59];
            case 54:
                error_8 = _3.sent();
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: 'publish',
                        destinationPath: destinationPath,
                        state: errorCode(error_8) === 'EEXIST' ? 'occupied' : 'failed', error: String(error_8),
                    })];
            case 55:
                _3.sent();
                if (!sourceHash) return [3 /*break*/, 58];
                return [4 /*yield*/, restoreNoClobber(asidePath, sourcePath, sourceHash, journalPath, journal, 'rollback')];
            case 56:
                restored = _3.sent();
                if (!!restored) return [3 /*break*/, 58];
                return [4 /*yield*/, appendJournal(journalPath, journal, {
                        operation: 'recovery-required',
                        sourcePath: sourcePath,
                        destinationPath: destinationPath,
                        asidePath: asidePath,
                        state: 'preserved-both-occupants',
                    })];
            case 57:
                _3.sent();
                args.jobLog("RECOVERY_REQUIRED: publish occupant at ".concat(destinationPath, "; original occupant at ").concat(sourcePath, "; aside preserved at ").concat(asidePath));
                refuse("publish and rollback occupants preserved at ".concat(destinationPath, ", ").concat(sourcePath, ", and ").concat(asidePath));
                _3.label = 58;
            case 58: throw error_8;
            case 59: return [4 /*yield*/, sha256(destinationPath)];
            case 60:
                if ((_3.sent()) !== workingHash)
                    refuse("published output hash mismatch at ".concat(destinationPath));
                return [4 /*yield*/, appendJournal(journalPath, journal, { operation: 'publish', destinationPath: destinationPath, state: 'complete' })];
            case 61:
                _3.sent();
                if (!preconditions) return [3 /*break*/, 63];
                _s = {
                    schema: 'tdarr/file-replacement-result/v1',
                    destinationPath: destinationPath
                };
                return [4 /*yield*/, identityOf(destinationPath)];
            case 62:
                _l = (_s.identity = _3.sent(),
                    _s.sha256 = workingHash,
                    _s);
                return [3 /*break*/, 64];
            case 63:
                _l = undefined;
                _3.label = 64;
            case 64:
                published = _l;
                if (published)
                    args.jobLog("MMH_REPLACEMENT_PUBLISHED ".concat(JSON.stringify(published)));
                if (!ownership) return [3 /*break*/, 66];
                return [4 /*yield*/, appendJournal(journalPath, journal, { operation: 'retain', destinationPath: asidePath, state: 'complete' })];
            case 65:
                _3.sent();
                return [3 /*break*/, 88];
            case 66:
                _m = sourceHash;
                if (!_m) return [3 /*break*/, 68];
                return [4 /*yield*/, sha256(asidePath)];
            case 67:
                _m = (_3.sent()) !== sourceHash;
                _3.label = 68;
            case 68:
                // Long reads first; the cheap name/identity checks run immediately before the aside is deleted.
                if (_m)
                    refuse("standalone aside drifted at ".concat(asidePath));
                return [4 /*yield*/, sha256(stagePath)];
            case 69:
                if ((_3.sent()) !== workingHash)
                    refuse("standalone stage drifted at ".concat(stagePath));
                if (!published) return [3 /*break*/, 81];
                return [4 /*yield*/, sha256(destinationPath)];
            case 70:
                destinationChanged = (_3.sent()) !== workingHash;
                _o = destinationChanged;
                if (_o) return [3 /*break*/, 72];
                return [4 /*yield*/, identityOf(destinationPath)];
            case 71:
                _o = (_3.sent()) !== published.identity;
                _3.label = 72;
            case 72:
                if (!_o) return [3 /*break*/, 74];
                return [4 /*yield*/, recoveryConflict(args, journalPath, journal, {
                        sourcePath: sourcePath,
                        destinationPath: destinationPath,
                        asidePath: asidePath,
                        state: 'destination-changed',
                    }, "destination changed after publish at ".concat(destinationPath, "; original preserved at ").concat(asidePath))];
            case 73:
                _3.sent();
                _3.label = 74;
            case 74:
                _q = sourcePath !== destinationPath;
                if (!_q) return [3 /*break*/, 76];
                return [4 /*yield*/, exists(sourcePath)];
            case 75:
                _q = (_3.sent());
                _3.label = 76;
            case 76:
                _p = _q;
                if (!_p) return [3 /*break*/, 79];
                _r = caseAlias;
                if (!_r) return [3 /*break*/, 78];
                return [4 /*yield*/, soleCaseAlias(destinationPath, sourcePath)];
            case 77:
                _r = ((_2 = (_3.sent())) === null || _2 === void 0 ? void 0 : _2.identity) === published.identity;
                _3.label = 78;
            case 78:
                _p = !(_r);
                _3.label = 79;
            case 79:
                if (!_p) return [3 /*break*/, 81];
                return [4 /*yield*/, recoveryConflict(args, journalPath, journal, {
                        sourcePath: sourcePath,
                        destinationPath: destinationPath,
                        asidePath: asidePath,
                        state: 'late-original-arrival-after-publish',
                    }, "late arrival at ".concat(sourcePath, "; original preserved at ").concat(asidePath))];
            case 80:
                _3.sent();
                _3.label = 81;
            case 81:
                if (!sourceHash) return [3 /*break*/, 83];
                return [4 /*yield*/, fs_1.promises.unlink(asidePath)];
            case 82:
                _3.sent();
                _3.label = 83;
            case 83: return [4 /*yield*/, appendJournal(journalPath, journal, { operation: 'retire', destinationPath: privatePath, state: 'complete' })];
            case 84:
                _3.sent();
                return [4 /*yield*/, fs_1.promises.unlink(stagePath)];
            case 85:
                _3.sent();
                return [4 /*yield*/, fs_1.promises.unlink(journalPath)];
            case 86:
                _3.sent();
                return [4 /*yield*/, fs_1.promises.rmdir(privatePath)];
            case 87:
                _3.sent();
                _3.label = 88;
            case 88:
                if (published)
                    args.variables.user.replaceResult = JSON.stringify(published);
                return [2 /*return*/, destinationPath];
        }
    });
}); };
// eslint-disable-next-line @typescript-eslint/no-unused-vars
var plugin = function (args) { return __awaiter(void 0, void 0, void 0, function () {
    var lib, preconditions, destinationPath;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                lib = require('../../../../../methods/lib')();
                // eslint-disable-next-line @typescript-eslint/no-unused-vars,no-param-reassign
                args.inputs = lib.loadDefaultValues(args.inputs, details);
                // eslint-disable-next-line no-param-reassign
                if (!args.variables)
                    args.variables = { user: {} };
                // eslint-disable-next-line no-param-reassign
                if (!args.variables.user)
                    args.variables.user = {};
                preconditions = preconditionsFrom(args);
                if (preconditions && args.variables.user.replaceOwnership) {
                    refuse('replaceOwnership and replacePreconditions are mutually exclusive');
                }
                if (!preconditions
                    && args.inputFileObj._id === args.originalLibraryFile._id
                    && args.inputFileObj.file_size === args.originalLibraryFile.file_size) {
                    args.jobLog('File has not changed, no need to replace file');
                    return [2 /*return*/, { outputFileObj: args.inputFileObj, outputNumber: 1, variables: args.variables }];
                }
                return [4 /*yield*/, safeReplace(args, preconditions ? undefined : ownershipFrom(args), preconditions)];
            case 1:
                destinationPath = _a.sent();
                return [2 /*return*/, { outputFileObj: { _id: destinationPath }, outputNumber: 1, variables: args.variables }];
        }
    });
}); };
exports.plugin = plugin;
