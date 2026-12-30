import{T as f}from"./TablePagination-COHGYWF2.js";import"./iframe-BlsQALJt.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-C-PaOWek.js";import"./index-Dvlul1XW.js";import"./Select-DltraoLu.js";import"./BUIRoutingProvider-C9OpZLZK.js";import"./openLink-DVq0sGc2.js";import"./Button-B2ypuVEg.js";import"./utils-DhCTgjKc.js";import"./Label-CJg8VzeF.js";import"./Hidden-DXJcQnBi.js";import"./filterDOMProps-DJ9FDx8P.js";import"./useLabel-ByC4Ex2X.js";import"./useLabels-C6hfL6xH.js";import"./number-BU7AL9Ha.js";import"./I18nProvider-DaLYAJ2W.js";import"./useButton-CsXA3phW.js";import"./usePress-BzC7Lco5.js";import"./textSelection-BTb7mPY-.js";import"./getMetaValue-BDK8c999.js";import"./useFocusRing-CXx5C-tO.js";import"./useHover-DnsSLGHH.js";import"./FieldError-DmSBqSQr.js";import"./Text-Dh23as0z.js";import"./Form-DIvNlJR3.js";import"./useFormValidation-C2FkspeQ.js";import"./ListBox-BG-c-9k3.js";import"./useCollection-Bornvkbo.js";import"./CollectionBuilder-Bw8_2A04.js";import"./keyboard-BY3ZhELh.js";import"./FocusScope-D5evHxdc.js";import"./useEvent-BACrYZtd.js";import"./useControlledState-BsBbttZv.js";import"./useLoadMoreSentinel-2e6HYSiM.js";import"./Autocomplete-DhTZqsYR.js";import"./useLocalizedStringFormatter-0KikILfZ.js";import"./SelectionIndicator-BWmjQyfw.js";import"./Separator-C80H9OsL.js";import"./useListState-aLmh2CNc.js";import"./Dialog-DUT7JGxO.js";import"./Heading-D-aT4tnG.js";import"./useOverlayTriggerState-VohiCDOk.js";import"./VisuallyHidden-DM1tgbIj.js";import"./animation-CXfdrkBG.js";import"./useField-SroiQ33-.js";import"./useFormReset-MRDvmw-j.js";import"./Input-DmE2BHqw.js";import"./SearchField-ChqY6PoD.js";import"./useTextField-BxelNxHn.js";import"./useFilter-DaE_n0Wb.js";import"./useCollectionAdapter-PtbwguwQ.js";import"./Avatar-D6z5Q4IX.js";import"./Skeleton-CFqRPuk3.js";import"./FieldLabel-BYC90mPT.js";import"./FieldError-CV2TDJMG.js";import"./Popover-Dx75f9Ka.js";import"./Text-BUW4buxS.js";import"./ButtonIcon-BbERL3j2.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
