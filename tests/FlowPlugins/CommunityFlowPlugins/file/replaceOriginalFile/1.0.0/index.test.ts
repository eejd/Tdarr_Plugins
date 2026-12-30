/* eslint-disable import/first */
import { createHash } from 'crypto';
import {
  existsSync, mkdtempSync, promises as fsp, rmSync, writeFileSync,
} from 'fs';
import os from 'os';
import path from 'path';
import { IpluginInputArgs } from '../../../../../../FlowPluginsTs/FlowHelpers/1.0.0/interfaces/interfaces';

const mockLib = { loadDefaultValues: jest.fn((inputs) => inputs) };
jest.mock('../../../../../../methods/lib', () => () => mockLib);

import { plugin, sha256 } from
  '../../../../../../FlowPluginsTs/CommunityFlowPlugins/file/replaceOriginalFile/1.0.0/index';

const digest = (value: string): string => createHash('sha256').update(value).digest('hex');

const makeArgs = (sourcePath: string, workingPath: string, ownership?: Record<string, unknown>): IpluginInputArgs => ({
  inputs: {},
  variables: { user: ownership ? { replaceOwnership: JSON.stringify(ownership) } : {} },
  inputFileObj: { _id: workingPath, file_size: 1 },
  originalLibraryFile: { _id: sourcePath, file_size: 2 },
  jobLog: jest.fn(),
} as unknown as IpluginInputArgs);

const replaceOwnership = (
  sourcePath: string,
  workingPath: string,
  destinationPath: string,
  root: string,
): Record<string, unknown> => ({
  schema: 'tdarr/file-replacement/v1',
  sourcePath,
  sourceSha256: digest('original'),
  workingPath,
  workingSha256: digest('replacement'),
  destinationPath,
  scratchDir: path.join(path.dirname(sourcePath), '.mmh-test.partial'),
  journalPath: path.join(root, 'journal.json'),
  retainOriginal: true,
});

// Run with TMPDIR on a case-insensitive and on a case-sensitive volume to cover both groups.
const tmpFoldsCase = ((): boolean => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'case-probe-'));
  try {
    writeFileSync(path.join(directory, 'probe.A'), 'x');
    return existsSync(path.join(directory, 'probe.a'));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
})();
const onFoldingVolume = tmpFoldsCase ? describe : describe.skip;
const onExactVolume = tmpFoldsCase ? describe.skip : describe;

describe('replaceOriginalFile Plugin', () => {
  let root: string;

  beforeEach(async () => {
    jest.clearAllMocks();
    root = await fsp.realpath(await fsp.mkdtemp(path.join(os.tmpdir(), 'replace-original-')));
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await fsp.rm(root, { recursive: true, force: true });
  });

  it('streams hashes for sparse files larger than 2 GiB', async () => {
    const sparsePath = path.join(root, 'large.mkv');
    await fsp.writeFile(sparsePath, 'x');
    await fsp.truncate(sparsePath, (2 * 1024 * 1024 * 1024) + 1024);

    await expect(sha256(sparsePath)).resolves.toMatch(/^[a-f0-9]{64}$/);
  }, 120000);

  it('returns unchanged files without filesystem work', async () => {
    const sourcePath = path.join(root, 'video.mkv');
    await fsp.writeFile(sourcePath, 'original');
    const args = makeArgs(sourcePath, sourcePath);
    args.inputFileObj.file_size = args.originalLibraryFile.file_size;

    const result = await plugin(args);

    expect(result.outputFileObj).toBe(args.inputFileObj);
    expect(args.jobLog).toHaveBeenCalledWith('File has not changed, no need to replace file');
  });

  it('uses the guarded private journaled directory and retains the owned original', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const ownership = replaceOwnership(sourcePath, workingPath, sourcePath, root);

    await plugin(makeArgs(sourcePath, workingPath, ownership));

    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('replacement');
    await expect(fsp.readFile(path.join(root, '.mmh-test.partial', 'original'), 'utf8')).resolves.toBe('original');
    const journal = await fsp.readFile(path.join(root, 'journal.json'), 'utf8');
    expect(journal).toContain('"retain"');
  });

  it('rejects mismatched, symlinked, and occupied guarded scratch directories', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const ownership = replaceOwnership(sourcePath, workingPath, sourcePath, root);
    ownership.scratchDir = path.join(root, 'other', '.mmh-test.partial');

    await expect(plugin(makeArgs(sourcePath, workingPath, ownership))).rejects.toThrow('unsafe private directory');
    ownership.scratchDir = path.join(root, '.mmh-test.partial');
    await fsp.mkdir(ownership.scratchDir as string);
    await expect(plugin(makeArgs(sourcePath, workingPath, ownership))).rejects.toThrow('private directory already occupied');
    await fsp.rmdir(ownership.scratchDir as string);
    await fsp.symlink(root, ownership.scratchDir as string);
    await expect(plugin(makeArgs(sourcePath, workingPath, ownership))).rejects.toThrow('private directory already occupied');
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
  });

  it('refuses an occupied supplied journal leaf without altering it or media', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    const journalPath = path.join(root, 'journal.json');
    const journalContent = 'pre-existing untrusted journal';
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    await fsp.writeFile(journalPath, journalContent, { mode: 0o600 });

    await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
      sourcePath, workingPath, sourcePath, root,
    )))).rejects.toThrow('plugin journal path already occupied');
    await expect(fsp.readFile(journalPath, 'utf8')).resolves.toBe(journalContent);
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
    await expect(fsp.readFile(workingPath, 'utf8')).resolves.toBe('replacement');
  });

  it('falls back to exclusive copy when staging crosses filesystems', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const realLink = fsp.link;
    jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
      if (path.basename(to.toString()) === 'stage') throw Object.assign(new Error('cross-device'), { code: 'EXDEV' });
      return realLink(from, to);
    });

    await plugin(makeArgs(sourcePath, workingPath, replaceOwnership(sourcePath, workingPath, sourcePath, root)));
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('replacement');
  });

  it('refuses symlink working inputs and same-size changed source bytes', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.symlink(sourcePath, workingPath);
    await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
      sourcePath, workingPath, sourcePath, root,
    )))).rejects.toThrow('expected regular file');
    await fsp.unlink(workingPath);
    await fsp.writeFile(sourcePath, 'changed!!');
    await fsp.writeFile(workingPath, 'replacement');
    await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
      sourcePath, workingPath, sourcePath, root,
    )))).rejects.toThrow('source or working file drifted');
  });

  it('rolls back via no-clobber link after publish fails and can restart safely', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const realLink = fsp.link;
    const link = jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
      if (path.basename(from.toString()) === 'stage') throw new Error('injected publish failure');
      return realLink(from, to);
    });
    const args = makeArgs(sourcePath, workingPath, replaceOwnership(sourcePath, workingPath, sourcePath, root));

    await expect(plugin(args)).rejects.toThrow('injected publish failure');
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
    await fsp.unlink(path.join(root, 'journal.json'));
    link.mockRestore();
    await fsp.rm(path.join(root, '.mmh-test.partial'), { recursive: true });
    await plugin(args);
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('replacement');
  });

  it('preserves both paths when a late arrival occupies the rollback slot', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    const destinationPath = path.join(root, 'final.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const realLink = fsp.link;
    jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
      if (path.basename(to.toString()) === 'stage') return realLink(from, to);
      if (from.toString().endsWith('/stage')) {
        await fsp.writeFile(destinationPath, 'late-final');
      } else {
        await fsp.writeFile(sourcePath, 'late-arr');
      }
      throw Object.assign(new Error('occupied'), { code: 'EEXIST' });
    });
    const args = makeArgs(sourcePath, workingPath, replaceOwnership(sourcePath, workingPath, destinationPath, root));
    await expect(plugin(args)).rejects.toThrow('RECOVERY_REQUIRED: publish and rollback occupants preserved');
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('late-arr');
    await expect(fsp.readFile(destinationPath, 'utf8')).resolves.toBe('late-final');
    await expect(fsp.readFile(path.join(root, '.mmh-test.partial', 'original'), 'utf8')).resolves.toBe('original');
    expect(args.jobLog).toHaveBeenCalledWith(expect.stringContaining('RECOVERY_REQUIRED'));
    expect(await fsp.readFile(path.join(root, 'journal.json'), 'utf8')).toContain('preserved-both-occupants');
  });

  it('journals an unexpected aside race and preserves a late original-slot arrival', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    const realRename = fsp.rename;
    jest.spyOn(fsp, 'rename').mockImplementation(async (from, to) => {
      await realRename(from, to);
      if (path.basename(to.toString()) === 'original') await fsp.writeFile(to, 'late-arr');
    });

    await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
      sourcePath, workingPath, sourcePath, root,
    )))).rejects.toThrow('unexpected bytes moved aside');
    await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('late-arr');
    expect(await fsp.readFile(path.join(root, 'journal.json'), 'utf8')).toContain('"restore"');
  });

  it('refuses a guarded restart with a pre-existing private aside without touching it', async () => {
    const sourcePath = path.join(root, 'video.mp4');
    const workingPath = path.join(root, 'working.mkv');
    const scratchDir = path.join(root, '.mmh-test.partial');
    await fsp.writeFile(sourcePath, 'original');
    await fsp.writeFile(workingPath, 'replacement');
    await fsp.mkdir(scratchDir);
    await fsp.writeFile(path.join(scratchDir, 'original'), 'original');

    await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
      sourcePath, workingPath, sourcePath, root,
    )))).rejects.toThrow('private directory already occupied');
    await expect(fsp.readFile(path.join(scratchDir, 'original'), 'utf8')).resolves.toBe('original');
  });

  it('publishes standalone work when the original is absent and retires all private artifacts', async () => {
    const sourcePath = path.join(root, 'missing.mp4');
    const cacheDirectory = path.join(root, 'cache');
    const workingPath = path.join(cacheDirectory, 'working.mkv');
    await fsp.mkdir(cacheDirectory);
    await fsp.writeFile(workingPath, 'replacement');

    const result = await plugin(makeArgs(sourcePath, workingPath));

    await expect(fsp.readFile(result.outputFileObj._id, 'utf8')).resolves.toBe('replacement');
    expect((await fsp.readdir(root)).filter((entry) => entry.startsWith('.mmh-'))).toEqual([]);
  });

  describe('validated-hash preconditions', () => {
    const identity = async (filePath: string): Promise<string> => {
      const stat = await fsp.stat(filePath, { bigint: true });
      return `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}`;
    };
    const setup = async (sourceName = 'video.mp4', workingName = 'video.mkv') => {
      const cacheDirectory = path.join(root, 'cache');
      await fsp.mkdir(cacheDirectory, { recursive: true });
      const sourcePath = path.join(root, sourceName);
      const workingPath = path.join(cacheDirectory, workingName);
      await fsp.writeFile(sourcePath, 'original');
      await fsp.writeFile(workingPath, 'replacement');
      const contract = {
        schema: 'tdarr/file-replacement-preconditions/v1',
        sourcePath,
        sourceIdentity: await identity(sourcePath),
        sourceSha256: digest('original'),
        workingPath,
        workingSha256: digest('replacement'),
        destinationPath: path.join(root, `${path.parse(sourceName).name}${path.extname(workingName)}`),
      };
      return { sourcePath, workingPath, contract };
    };
    const argsFor = (
      sourcePath: string,
      workingPath: string,
      user: Record<string, string>,
    ): IpluginInputArgs => ({
      inputs: {},
      variables: { user },
      inputFileObj: { _id: workingPath, file_size: 11 },
      originalLibraryFile: { _id: sourcePath, file_size: 8 },
      jobLog: jest.fn(),
    } as unknown as IpluginInputArgs);
    const artifacts = async () => (await fsp.readdir(root)).filter((entry) => entry.startsWith('.mmh-'));

    afterEach(() => jest.restoreAllMocks());

    it('publishes a changed extension, retains nothing, and emits locate markers', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const args = argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) });

      const result = await plugin(args);

      expect(result.outputFileObj._id).toBe(contract.destinationPath);
      await expect(fsp.readFile(contract.destinationPath, 'utf8')).resolves.toBe('replacement');
      await expect(fsp.lstat(sourcePath)).rejects.toThrow('ENOENT');
      expect(await artifacts()).toEqual([]);
      const logs = (args.jobLog as jest.Mock).mock.calls.map((call) => String(call[0]));
      expect(logs.findIndex((line) => line.startsWith('MMH_REPLACEMENT_CONTEXT ')))
        .toBeLessThan(logs.findIndex((line) => line.startsWith('MMH_REPLACEMENT_PUBLISHED ')));
      const context = JSON.parse(logs.find((line) => line.startsWith('MMH_REPLACEMENT_CONTEXT '))!.split(' ').slice(1).join(' '));
      expect(context.journalPath).toBe(args.variables.user.replaceJournal);
      const outcome = JSON.parse(args.variables.user.replaceResult);
      expect(outcome).toMatchObject({ destinationPath: contract.destinationPath, sha256: digest('replacement') });
      expect(outcome.identity).toBe(await identity(contract.destinationPath));
    });

    it('publishes in place for the same extension', async () => {
      const { sourcePath, workingPath, contract } = await setup('movie.mkv', 'movie.mkv');
      const args = argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) });

      await plugin(args);

      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('replacement');
      expect(await artifacts()).toEqual([]);
    });

    it('rejects both contracts, malformed contracts, and absent user variables safely', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const both = argsFor(sourcePath, workingPath, {
        replacePreconditions: JSON.stringify(contract), replaceOwnership: '{}',
      });
      await expect(plugin(both)).rejects.toThrow('mutually exclusive');
      for (const broken of [
        '{not json', JSON.stringify({ ...contract, sourceSha256: 'ABC' }),
        JSON.stringify({ ...contract, sourcePath: 'relative.mp4' }),
        JSON.stringify({ ...contract, workingPath: `${root}/cache/../cache/video.mkv` }),
        JSON.stringify({ ...contract, destinationPath: path.join(root, 'other.mkv') }),
        JSON.stringify({ ...contract, sourceIdentity: 'x' }),
      ]) {
        await expect(plugin(argsFor(sourcePath, workingPath, { replacePreconditions: broken }))).rejects.toThrow('RECOVERY_REQUIRED');
      }
      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
      expect(await artifacts()).toEqual([]);
    });

    it('initializes absent user variables for a contract-free standalone replacement', async () => {
      const { sourcePath, workingPath } = await setup();
      const bare = { ...argsFor(sourcePath, workingPath, {}), variables: undefined } as unknown as IpluginInputArgs;

      const result = await plugin(bare);

      await expect(fsp.readFile(result.outputFileObj._id, 'utf8')).resolves.toBe('replacement');
    });

    it('refuses same-path aliases even when the file looks unchanged', async () => {
      const { sourcePath, contract } = await setup();
      const aliased = { ...contract, workingPath: sourcePath, destinationPath: sourcePath };
      const args = argsFor(sourcePath, sourcePath, { replacePreconditions: JSON.stringify(aliased) });
      args.inputFileObj.file_size = args.originalLibraryFile.file_size;
      await expect(plugin(args)).rejects.toThrow('alias');
    });

    it('refuses same-size byte changes, new inodes, and changed candidates', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const run = () => plugin(argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) }));

      await fsp.writeFile(sourcePath, 'ORIGINAL');
      await expect(run()).rejects.toThrow('RECOVERY_REQUIRED');

      await fsp.writeFile(sourcePath, 'original');
      await fsp.unlink(sourcePath);
      await fsp.writeFile(sourcePath, 'original');
      await expect(run()).rejects.toThrow('identity drift');

      const fresh = await setup('fresh.mp4', 'fresh.mkv');
      await fsp.writeFile(fresh.workingPath, 'REPLACEMEN');
      await expect(plugin(argsFor(fresh.sourcePath, fresh.workingPath, {
        replacePreconditions: JSON.stringify(fresh.contract),
      }))).rejects.toThrow('drifted');
      await expect(fsp.readFile(fresh.sourcePath, 'utf8')).resolves.toBe('original');
    });

    it('refuses a missing guarded source and symlinked parents', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      await fsp.unlink(sourcePath);
      await expect(plugin(argsFor(sourcePath, workingPath, {
        replacePreconditions: JSON.stringify(contract),
      }))).rejects.toThrow('RECOVERY_REQUIRED');

      const real = path.join(root, 'real');
      await fsp.mkdir(real);
      await fsp.symlink(real, path.join(root, 'link'));
      const linkedSource = path.join(root, 'link', 'a.mp4');
      await fsp.writeFile(linkedSource, 'original');
      const linked = {
        ...contract,
        sourcePath: linkedSource,
        sourceIdentity: await identity(linkedSource),
        destinationPath: path.join(root, 'link', 'a.mkv'),
      };
      await expect(plugin(argsFor(linkedSource, workingPath, {
        replacePreconditions: JSON.stringify(linked),
      }))).rejects.toThrow('symlinked');
    });

    it('preserves a late original-path arrival without deleting the aside', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const realRename = fsp.rename.bind(fsp);
      jest.spyOn(fsp, 'rename').mockImplementation(async (from, to) => {
        await realRename(from, to);
        if (from === sourcePath) await fsp.writeFile(sourcePath, 'new import');
      });
      const args = argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) });

      await expect(plugin(args)).rejects.toThrow('late arrival');

      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('new import');
      await expect(fsp.lstat(contract.destinationPath)).rejects.toThrow('ENOENT');
      const [privateName] = await artifacts();
      await expect(fsp.readFile(path.join(root, privateName, 'original'), 'utf8')).resolves.toBe('original');
      const journal = JSON.parse(await fsp.readFile(path.join(root, privateName, 'replacement.json'), 'utf8'));
      expect(journal.actions.some((action: Record<string, unknown>) => action.state === 'late-original-arrival')).toBe(true);
    });

    it('keeps an occupying destination arrival and restores the original', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const realRename = fsp.rename.bind(fsp);
      jest.spyOn(fsp, 'rename').mockImplementation(async (from, to) => {
        await realRename(from, to);
        if (from === sourcePath) await fsp.writeFile(contract.destinationPath, 'other arrival');
      });

      await expect(plugin(argsFor(sourcePath, workingPath, {
        replacePreconditions: JSON.stringify(contract),
      }))).rejects.toThrow();

      await expect(fsp.readFile(contract.destinationPath, 'utf8')).resolves.toBe('other arrival');
      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
    });

    it('treats a source swapped just before the aside move as unexpected and restores it', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const realLink = fsp.link.bind(fsp);
      jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
        await realLink(from, to);
        if (String(to).endsWith(`${path.sep}stage`)) {
          await fsp.unlink(sourcePath);
          await fsp.writeFile(sourcePath, 'swapped!');
        }
      });

      await expect(plugin(argsFor(sourcePath, workingPath, {
        replacePreconditions: JSON.stringify(contract),
      }))).rejects.toThrow('identity');

      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('swapped!');
      await expect(fsp.lstat(contract.destinationPath)).rejects.toThrow('ENOENT');
    });

    it('refuses empty and null contracts instead of falling back to an unguarded replace', async () => {
      const { sourcePath, workingPath } = await setup();
      for (const broken of ['', 'null', '[]']) {
        await expect(plugin(argsFor(sourcePath, workingPath, { replacePreconditions: broken })))
          .rejects.toThrow('RECOVERY_REQUIRED');
      }
      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
    });

    it('preserves the aside when an original-path arrival lands after publish', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const args = argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) });
      (args.jobLog as jest.Mock).mockImplementation((line: string) => {
        if (String(line).startsWith('MMH_REPLACEMENT_PUBLISHED ')) require('fs').writeFileSync(sourcePath, 'late import');
      });

      await expect(plugin(args)).rejects.toThrow('late arrival');

      await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('late import');
      await expect(fsp.readFile(contract.destinationPath, 'utf8')).resolves.toBe('replacement');
      const [privateName] = await artifacts();
      await expect(fsp.readFile(path.join(root, privateName, 'original'), 'utf8')).resolves.toBe('original');
      expect(args.variables.user.replaceResult).toBeUndefined();
    });

    it('preserves the aside when a different file replaces the destination after publish', async () => {
      const { sourcePath, workingPath, contract } = await setup();
      const args = argsFor(sourcePath, workingPath, { replacePreconditions: JSON.stringify(contract) });
      (args.jobLog as jest.Mock).mockImplementation((line: string) => {
        if (String(line).startsWith('MMH_REPLACEMENT_PUBLISHED ')) {
          const fs = require('fs');
          fs.unlinkSync(contract.destinationPath);
          fs.writeFileSync(contract.destinationPath, 'replacement'); // same bytes, new inode
        }
      });

      await expect(plugin(args)).rejects.toThrow('destination changed');

      const [privateName] = await artifacts();
      await expect(fsp.readFile(path.join(root, privateName, 'original'), 'utf8')).resolves.toBe('original');
    });

    it('preserves the original when the published destination changes before retirement', async () => {
      const { sourcePath, workingPath, contract } = await setup('movie.mkv', 'movie.mkv');
      const realLink = fsp.link.bind(fsp);
      jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
        await realLink(from, to);
        if (to === contract.destinationPath) {
          await fsp.unlink(contract.destinationPath);
          await fsp.writeFile(contract.destinationPath, 'someone else');
        }
      });

      await expect(plugin(argsFor(sourcePath, workingPath, {
        replacePreconditions: JSON.stringify(contract),
      }))).rejects.toThrow('RECOVERY_REQUIRED');

      await expect(fsp.readFile(contract.destinationPath, 'utf8')).resolves.toBe('someone else');
      const [privateName] = await artifacts();
      await expect(fsp.readFile(path.join(root, privateName, 'original'), 'utf8')).resolves.toBe('original');
    });
  });

  describe('extension case-only replacement', () => {
    const setup = async () => {
      const cacheDirectory = path.join(root, 'cache');
      await fsp.mkdir(cacheDirectory);
      const sourcePath = path.join(root, 'movie.MKV');
      const workingPath = path.join(cacheDirectory, 'movie.mkv');
      const destinationPath = path.join(root, 'movie.mkv');
      await fsp.writeFile(sourcePath, 'original');
      await fsp.writeFile(workingPath, 'replacement');
      const stat = await fsp.stat(sourcePath, { bigint: true });
      const contract = {
        schema: 'tdarr/file-replacement-preconditions/v1',
        sourcePath,
        sourceIdentity: `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}`,
        sourceSha256: digest('original'),
        workingPath,
        workingSha256: digest('replacement'),
        destinationPath,
      };
      const args = {
        inputs: {},
        variables: { user: { replacePreconditions: JSON.stringify(contract) } as Record<string, string> },
        inputFileObj: { _id: workingPath, file_size: 11 },
        originalLibraryFile: { _id: sourcePath, file_size: 8 },
        jobLog: jest.fn(),
      } as unknown as IpluginInputArgs;
      return {
        sourcePath, workingPath, destinationPath, args,
      };
    };
    const media = async () => (await fsp.readdir(root)).filter((entry) => entry.startsWith('movie.')).sort();
    const aside = async () => {
      const [privateName] = (await fsp.readdir(root)).filter((entry) => entry.startsWith('.mmh-'));
      return fsp.readFile(path.join(root, privateName, 'original'), 'utf8');
    };
    const afterPublish = (args: IpluginInputArgs, action: () => void) => {
      (args.jobLog as jest.Mock).mockImplementation((line: string) => {
        if (String(line).startsWith('MMH_REPLACEMENT_PUBLISHED ')) action();
      });
    };

    onFoldingVolume('on a case-insensitive volume', () => {
      beforeEach(async () => {
        // Prove the volume aliases the two spellings before relying on it.
        const probe = path.join(root, 'probe.MKV');
        await fsp.writeFile(probe, 'x');
        expect((await fsp.stat(path.join(root, 'probe.mkv'))).ino).toBe((await fsp.stat(probe)).ino);
        await fsp.unlink(probe);
      });

      it('publishes only the new spelling and does not replace twice on resume', async () => {
        const { destinationPath, args } = await setup();

        await expect(plugin(args)).resolves.toMatchObject({ outputFileObj: { _id: destinationPath } });

        expect(await media()).toEqual(['movie.mkv']);
        expect((await fsp.readdir(root)).filter((entry) => entry.startsWith('.mmh-'))).toEqual([]);
        expect(JSON.parse(args.variables.user.replaceResult).sha256).toBe(digest('replacement'));
        await expect(plugin(args)).rejects.toThrow('identity drift');
        expect(await media()).toEqual(['movie.mkv']);
        await expect(fsp.readFile(destinationPath, 'utf8')).resolves.toBe('replacement');
      });

      it('does not relax the ownership path', async () => {
        const { sourcePath, workingPath, destinationPath } = await setup();
        await expect(plugin(makeArgs(sourcePath, workingPath, replaceOwnership(
          sourcePath, workingPath, destinationPath, root,
        )))).rejects.toThrow('occupied path');
        expect(await media()).toEqual(['movie.MKV']);
      });

      it('refuses a source that has a second hard link', async () => {
        const { sourcePath, args } = await setup();
        await fsp.link(sourcePath, path.join(root, 'other-link'));
        await expect(plugin(args)).rejects.toThrow('occupied path');
        expect(await media()).toEqual(['movie.MKV']);
      });

      it('restores the old spelling when publication fails', async () => {
        const { sourcePath, destinationPath, args } = await setup();
        const realLink = fsp.link.bind(fsp);
        jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
          if (to === destinationPath) throw new Error('injected publish failure');
          return realLink(from, to);
        });
        await expect(plugin(args)).rejects.toThrow('injected publish failure');
        expect(await media()).toEqual(['movie.MKV']);
        await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
      });

      it('keeps the aside across a crash between moving aside and publishing', async () => {
        const { destinationPath, args } = await setup();
        const realLink = fsp.link.bind(fsp);
        let crashed = (): void => undefined;
        const crash = new Promise<void>((resolve) => { crashed = resolve; });
        jest.spyOn(fsp, 'link').mockImplementation(async (from, to) => {
          if (to !== destinationPath) return realLink(from, to);
          crashed();
          return new Promise<void>(() => undefined); // the process never comes back
        });
        plugin(args);
        await crash;

        await expect(plugin(args)).rejects.toThrow('guarded original is missing');
        expect(await media()).toEqual([]);
        expect(await aside()).toBe('original');
      });

      it.each(['movie.MKV', 'movie.mkv'])('preserves a late %s arrival after moving aside', async (name) => {
        const { sourcePath, args } = await setup();
        const realRename = fsp.rename.bind(fsp);
        jest.spyOn(fsp, 'rename').mockImplementation(async (from, to) => {
          await realRename(from, to);
          if (from === sourcePath) await fsp.writeFile(path.join(root, name), 'late');
        });
        await expect(plugin(args)).rejects.toThrow('late arrival');
        expect(await media()).toEqual([name]);
        await expect(fsp.readFile(path.join(root, name), 'utf8')).resolves.toBe('late');
        expect(await aside()).toBe('original');
      });

      it.each([
        ['a new file under the old spelling', 'movie.MKV', 'late'],
        ['same bytes on a new inode', 'movie.mkv', 'replacement'],
      ])('preserves the aside when %s appears after publish', async (_label, name, bytes) => {
        const { destinationPath, args } = await setup();
        afterPublish(args, () => {
          rmSync(destinationPath);
          writeFileSync(path.join(root, name), bytes);
        });
        await expect(plugin(args)).rejects.toThrow('destination changed');
        expect(await media()).toEqual([name]);
        await expect(fsp.readFile(path.join(root, name), 'utf8')).resolves.toBe(bytes);
        expect(await aside()).toBe('original');
      });

      it('preserves the aside when the published entry is respelled', async () => {
        const { sourcePath, destinationPath, args } = await setup();
        afterPublish(args, () => require('fs').renameSync(destinationPath, sourcePath));
        await expect(plugin(args)).rejects.toThrow('late arrival');
        expect(await media()).toEqual(['movie.MKV']);
        expect(await aside()).toBe('original');
        expect(args.variables.user.replaceResult).toBeUndefined();
      });
    });

    onExactVolume('on a case-sensitive volume', () => {
      it('replaces when the other spelling is genuinely absent', async () => {
        const { args } = await setup();
        await plugin(args);
        expect(await media()).toEqual(['movie.mkv']);
      });

      it.each([
        ['distinct file', async (_source: string, destination: string) => fsp.writeFile(destination, 'occupant')],
        ['hard link', async (source: string, destination: string) => fsp.link(source, destination)],
        ['symlink', async (source: string, destination: string) => fsp.symlink(source, destination)],
      ])('refuses a %s at the other spelling', async (_label, occupy) => {
        const { sourcePath, destinationPath, args } = await setup();
        await occupy(sourcePath, destinationPath);
        const before = await fsp.lstat(destinationPath);

        await expect(plugin(args)).rejects.toThrow('occupied path');

        expect(await media()).toEqual(['movie.MKV', 'movie.mkv']);
        expect((await fsp.lstat(destinationPath)).ino).toBe(before.ino);
        await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('original');
      });

      it('preserves the aside when the old spelling arrives after publish', async () => {
        const { sourcePath, destinationPath, args } = await setup();
        afterPublish(args, () => writeFileSync(sourcePath, 'late'));
        await expect(plugin(args)).rejects.toThrow('late arrival');
        await expect(fsp.readFile(sourcePath, 'utf8')).resolves.toBe('late');
        await expect(fsp.readFile(destinationPath, 'utf8')).resolves.toBe('replacement');
        expect(await aside()).toBe('original');
      });
    });
  });
});
