import{T as f}from"./TablePagination-CslsFMTt.js";import"./iframe-BlM7CLkO.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-BMvc92QP.js";import"./index-8GNOmm5-.js";import"./Select-CQrRO8Ov.js";import"./BUIRoutingProvider-D-Vbw4ec.js";import"./openLink-Dq5Cq5iB.js";import"./Button-Dv0bgW5D.js";import"./utils-DHEiC6Yn.js";import"./Label-D7q7qmGT.js";import"./Hidden-CU2OIGYY.js";import"./filterDOMProps-B-YFMZb8.js";import"./useLabel-B__aqb2k.js";import"./useLabels-D0JVfXcn.js";import"./number-B4kw7ocd.js";import"./I18nProvider-iNZ8Pw_I.js";import"./useButton-CWzEnuvk.js";import"./usePress-7sQkh8Cu.js";import"./textSelection-BsZlXkOW.js";import"./getMetaValue-DlCq8zHr.js";import"./useFocusRing-CNlkCidc.js";import"./useHover-BwqHJ5XO.js";import"./FieldError-BDLbjLQk.js";import"./Text-DSlNOT5Z.js";import"./Form-k30rLOcx.js";import"./useFormValidation-CrFGdp23.js";import"./ListBox-qQHIPIOr.js";import"./useCollection-DL3TbPvX.js";import"./CollectionBuilder-Bdbk-ANa.js";import"./keyboard-D8hFKcOU.js";import"./FocusScope-D1VNDE2X.js";import"./useEvent-DEZfI2fd.js";import"./useControlledState-jPc9rnMy.js";import"./useLoadMoreSentinel-CCv6Cbzt.js";import"./Autocomplete-miYb87o1.js";import"./useLocalizedStringFormatter-DAhqx-ib.js";import"./SelectionIndicator-BWQQNcE_.js";import"./Separator-D4_uUk5d.js";import"./useListState-CltDFv6I.js";import"./Dialog-4Ze1qJsN.js";import"./Heading-BaAC8fxk.js";import"./useOverlayTriggerState-B6sPuOvO.js";import"./VisuallyHidden-BXh6VJBL.js";import"./animation-CBWG-fdc.js";import"./useField-56w8EkjX.js";import"./useFormReset-BYbtmJ2F.js";import"./Input-LWM77R3i.js";import"./SearchField-B2gb1_8h.js";import"./useTextField-B_pcdsTg.js";import"./useFilter-CpnRDA7W.js";import"./useCollectionAdapter-rcZbCzs5.js";import"./Avatar-xTqybjMX.js";import"./Skeleton-BeWPaozK.js";import"./FieldLabel-CoxWQi61.js";import"./FieldError-CGYdQyxC.js";import"./Popover-BYRwQgX2.js";import"./Text-TjykRmch.js";import"./ButtonIcon-DDji1txt.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
