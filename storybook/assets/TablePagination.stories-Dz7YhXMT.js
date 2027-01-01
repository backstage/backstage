import{T as f}from"./TablePagination-CGfkZvwT.js";import"./iframe-BQijJ9-k.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-Bj0NYKXY.js";import"./index-BXTg2Gdz.js";import"./Select-D0UqY9JV.js";import"./BUIRoutingProvider-Dcp5pTM5.js";import"./openLink-DedvWc5P.js";import"./Button-lyXAZNqR.js";import"./utils-yf_V4vf2.js";import"./Label-R4P5q3yg.js";import"./Hidden-94En2gfb.js";import"./filterDOMProps-CGFj5bSJ.js";import"./useLabel-DTcPSjUS.js";import"./useLabels-DmcuRGG6.js";import"./number-DYNl-le8.js";import"./I18nProvider-CFeBLniN.js";import"./useButton-CbhGrxtC.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./getMetaValue-yeooMvCv.js";import"./useFocusRing-64vOhNoL.js";import"./useHover-BOfuEraN.js";import"./FieldError-BDFAfB9v.js";import"./Text-CjlfHrEA.js";import"./Form-BtTJ14jK.js";import"./useFormValidation-Dv6BjgY0.js";import"./ListBox-DnsknXPW.js";import"./useCollection-BH_cICCy.js";import"./CollectionBuilder-DPAV4WLi.js";import"./keyboard-CG4FtGqb.js";import"./FocusScope-DeyTBGY2.js";import"./useEvent-Td0jysE3.js";import"./useControlledState-Bk2X0dYt.js";import"./useLoadMoreSentinel-DFIhcNE0.js";import"./Autocomplete-DDvJ8X4E.js";import"./useLocalizedStringFormatter-SklBqRCO.js";import"./SelectionIndicator-B8hmLKo0.js";import"./Separator-7rOiMtGd.js";import"./useListState-DIB9zZPA.js";import"./Dialog-BbYtlcr9.js";import"./Heading-6VRJVUAN.js";import"./useOverlayTriggerState-CEidx8x4.js";import"./VisuallyHidden-CyZp66nJ.js";import"./animation-rAb3qa-p.js";import"./useField-DrDyU4xN.js";import"./useFormReset-tQ6hd5Bl.js";import"./Input-C_zcy0BL.js";import"./SearchField-CFwh9dcO.js";import"./useTextField-BHRZiyzt.js";import"./useFilter-BjQuGyEc.js";import"./useCollectionAdapter-DXgOi_hZ.js";import"./Avatar-C4VBwrx7.js";import"./Skeleton-YR_DKF1K.js";import"./FieldLabel-BZCsF-kZ.js";import"./FieldError-uMVOrALw.js";import"./Popover-J0Jla0OQ.js";import"./Text-B12bciYE.js";import"./ButtonIcon-Boczx9LZ.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onFirstPage: noop,
    onNextPage: noop,
    onPreviousPage: noop,
    onLastPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showFirstLastButtons: true
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined,
    onFirstPage: undefined,
    onLastPage: undefined
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...g.parameters?.docs?.source}}};const Co=["Default","WithFirstLastButtons","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{i as CursorPagination,p as CustomLabel,o as Default,g as EmptyState,r as FirstPage,a as LastPage,s as MiddlePage,t as WithFirstLastButtons,n as WithoutPageSizeOptions,Co as __namedExportsOrder,Fo as default};
