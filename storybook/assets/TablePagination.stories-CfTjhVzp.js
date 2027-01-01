import{T as f}from"./TablePagination-DDsrrdPv.js";import"./iframe-CHr1Mr1f.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-Bwaql2A-.js";import"./index-DT31fbvd.js";import"./Select-CJa19e6K.js";import"./BUIRoutingProvider-B0fWUCkI.js";import"./openLink-CVvHQPVr.js";import"./Button-AjRFD5Xt.js";import"./utils-BQYiFMzT.js";import"./Label-CsfiQ6Mu.js";import"./Hidden-FmCdvfs2.js";import"./filterDOMProps-DBDzakSp.js";import"./useLabel-DT-iQ2A7.js";import"./useLabels-B69CyS5u.js";import"./number-CcMRBCSw.js";import"./I18nProvider-SNg35ZO9.js";import"./useButton-Dh9ZeKZt.js";import"./usePress-Bb4jHhEZ.js";import"./textSelection-BF-nAtVR.js";import"./getMetaValue-BHwnTTcn.js";import"./useFocusRing-BEkBZy44.js";import"./useHover-CXN9QW42.js";import"./FieldError-t0TmtS0K.js";import"./Text-BkIwty03.js";import"./Form-DXQVxY_N.js";import"./useFormValidation-BTEFhE1X.js";import"./ListBox-BJ00a9pi.js";import"./useCollection-D5MHyhJF.js";import"./CollectionBuilder-w1yDqpXj.js";import"./keyboard-BIkDG9LV.js";import"./FocusScope-BM9WQhXn.js";import"./useEvent-bd-Lj6r4.js";import"./useControlledState-Bsrldiy7.js";import"./useLoadMoreSentinel-5pzo45qM.js";import"./Autocomplete-Cjwd0E5w.js";import"./useLocalizedStringFormatter-D9S1BhvI.js";import"./SelectionIndicator-hZ2aJyFA.js";import"./Separator-BZfU-5n-.js";import"./useListState--dRm9Sdv.js";import"./Dialog-Cw_SaFke.js";import"./Heading-DEBigDmy.js";import"./useOverlayTriggerState-cbgtZx68.js";import"./VisuallyHidden-CFlQHeHa.js";import"./animation-DZyExQU9.js";import"./useField-CFsNGivn.js";import"./useFormReset-zzFoRd2l.js";import"./Input-BlxJUvmP.js";import"./SearchField-Bs90MpfF.js";import"./useTextField-DW3Rc6Bj.js";import"./useFilter-CDLQN_7u.js";import"./useCollectionAdapter-DVme9gEZ.js";import"./Avatar-DL6QCge7.js";import"./Skeleton-CdHrW78h.js";import"./FieldLabel-D2hCjUhY.js";import"./FieldError---9WD0r6.js";import"./Popover-DJUZnazo.js";import"./Text-DYW24AJM.js";import"./ButtonIcon-DtQyDTCc.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
