import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpHeaders, HttpResponse } from '@angular/common/http';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { WhistleBlowerReportService } from '../service/whistle-blower-report.service';
import { IWhistleBlowerReport } from '../whistle-blower-report.model';

import { WhistleBlowerReportComponent } from './whistle-blower-report.component';
import SpyInstance = jest.SpyInstance;

describe('WhistleBlowerReport Management Component', () => {
  let comp: WhistleBlowerReportComponent;
  let fixture: ComponentFixture<WhistleBlowerReportComponent>;
  let service: WhistleBlowerReportService;
  let routerNavigateSpy: SpyInstance<Promise<boolean>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([{ path: 'whistle-blower-report', component: WhistleBlowerReportComponent }]),
        HttpClientTestingModule,
      ],
      declarations: [WhistleBlowerReportComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({
              defaultSort: 'id,asc',
            }),
            queryParamMap: of(
              jest.requireActual('@angular/router').convertToParamMap({
                page: '1',
                size: '1',
                sort: 'id,desc',
              })
            ),
            snapshot: { queryParams: {} },
          },
        },
      ],
    })
      .overrideTemplate(WhistleBlowerReportComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(WhistleBlowerReportComponent);
    comp = fixture.componentInstance;
    service = TestBed.inject(WhistleBlowerReportService);
    routerNavigateSpy = jest.spyOn(comp.router, 'navigate');

    const headers = new HttpHeaders();
    jest.spyOn(service, 'query').mockReturnValue(
      of(
        new HttpResponse({
          body: [{ id: 'ABC' }],
          headers,
        })
      )
    );
  });

  it('Should call load all on init', () => {
    // WHEN
    comp.ngOnInit();

    // THEN
    expect(service.query).toHaveBeenCalled();
    expect(comp.whistleBlowerReports?.[0]).toEqual(expect.objectContaining({ id: 'ABC' }));
  });

  describe('trackById', () => {
    it('Should return id for item or index if no id', () => {
      const entity: IWhistleBlowerReport = { id: 'ABC' };
      const emptyEntity: IWhistleBlowerReport = { id: undefined };
      expect(comp.trackById(0, entity)).toBe('ABC');
      expect(comp.trackById(1, emptyEntity)).toBe(1);
    });
  });

  it('should load a page', () => {
    // WHEN
    comp.navigateToPage(1);

    // THEN
    expect(routerNavigateSpy).toHaveBeenCalled();
  });

  it('should calculate the sort attribute for an id', () => {
    // WHEN
    comp.ngOnInit();

    // THEN
    expect(service.query).toHaveBeenLastCalledWith(expect.objectContaining({ sort: ['id,desc'] }));
  });

  it('should calculate the sort attribute for a non-id attribute', () => {
    // GIVEN
    comp.predicate = 'name';

    // WHEN
    comp.navigateToWithComponentValues();

    // THEN
    expect(routerNavigateSpy).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        queryParams: expect.objectContaining({
          sort: ['name,asc'],
        }),
      })
    );
  });
});
