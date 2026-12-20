import{T as f}from"./TablePagination-B9k7Xy1U.js";import"./iframe-wOQ48tvl.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-CBLoYG0b.js";import"./index-D9pkheSS.js";import"./Select-la8wdi7Q.js";import"./BUIRoutingProvider-BCzoMWpn.js";import"./openLink-BAlh8m2g.js";import"./Button-CI5UUkhm.js";import"./utils-BMN5EPJK.js";import"./Label-B5X2HxGe.js";import"./Hidden-vcBl7Guh.js";import"./filterDOMProps-4WW7YgQ9.js";import"./useLabel-DT77pOmr.js";import"./useLabels-CqLv0P9p.js";import"./number-CKjuzDMG.js";import"./I18nProvider-BWhHJcWj.js";import"./useButton-2sdE1FS7.js";import"./usePress-B1A3Gsr7.js";import"./textSelection-BSB1lUtl.js";import"./getMetaValue-BIdg-ha7.js";import"./useFocusRing-ChoIdzON.js";import"./useHover-BAVrh_8W.js";import"./FieldError-BR69Jx0s.js";import"./Text-Cmwu8jx5.js";import"./Form-CjaEv97T.js";import"./useFormValidation-CSExzoqA.js";import"./ListBox-Bm4Q3vPr.js";import"./useCollection-BLQ7JVZi.js";import"./CollectionBuilder-EIwtREYM.js";import"./keyboard-5a99rQ90.js";import"./FocusScope-jz7nxUrC.js";import"./useEvent-C1nFOXZL.js";import"./useControlledState-BrL7wu9M.js";import"./useLoadMoreSentinel-CTk5APOj.js";import"./Autocomplete-3UtPbs2L.js";import"./useLocalizedStringFormatter-B-Mg3XxB.js";import"./SelectionIndicator-BRmikCOn.js";import"./Separator-B6K-GaZE.js";import"./useListState-ajSpnI9X.js";import"./Dialog-XLc8_I8Q.js";import"./Heading-l4Aakeym.js";import"./useOverlayTriggerState-DnHcqmJI.js";import"./VisuallyHidden-cYA0LOPq.js";import"./animation-DJAkQpUR.js";import"./useField-BrZDWD5o.js";import"./useFormReset-FGAApq89.js";import"./Input-CczGhODW.js";import"./SearchField-BZjQStc8.js";import"./useTextField-DNu5Y2Vq.js";import"./useFilter-Cd6jXjZr.js";import"./useCollectionAdapter-D_usw-1m.js";import"./Avatar-dlsmcQ9C.js";import"./Skeleton-KyqzUsWq.js";import"./FieldLabel-BeNSih5l.js";import"./FieldError-DOO_RjqY.js";import"./Popover-CEuE2Sgu.js";import"./Text-ZSI5-IuA.js";import"./ButtonIcon-Rur7XhM3.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
