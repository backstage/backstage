import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-CHr1Mr1f.js";import{T as y}from"./TestRouter-DxTytmgX.js";import{P as l}from"./PluginHeader-DzKo-ETW.js";import{C as p}from"./Container-CXhidQhT.js";import{T as t}from"./Text-DYW24AJM.js";import{B as j}from"./BUIProvider-Cepht2Xn.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BiPFgPXy.js";import"./index-DT31fbvd.js";import"./utils-BQYiFMzT.js";import"./useObjectRef-Bwaql2A-.js";import"./useCollection-D5MHyhJF.js";import"./CollectionBuilder-w1yDqpXj.js";import"./filterDOMProps-DBDzakSp.js";import"./openLink-CVvHQPVr.js";import"./Hidden-FmCdvfs2.js";import"./keyboard-BIkDG9LV.js";import"./getMetaValue-BHwnTTcn.js";import"./FocusScope-BM9WQhXn.js";import"./useEvent-bd-Lj6r4.js";import"./useFocusRing-BEkBZy44.js";import"./I18nProvider-SNg35ZO9.js";import"./usePress-Bb4jHhEZ.js";import"./textSelection-BF-nAtVR.js";import"./useControlledState-Bsrldiy7.js";import"./Link-4tmfZoh-.js";import"./useLink-SM2Fu5ye.js";import"./useHover-CXN9QW42.js";import"./useLocalizedStringFormatter-D9S1BhvI.js";import"./Button-AjRFD5Xt.js";import"./Label-CsfiQ6Mu.js";import"./useLabel-DT-iQ2A7.js";import"./useLabels-B69CyS5u.js";import"./number-CcMRBCSw.js";import"./useButton-Dh9ZeKZt.js";import"./Menu-aVhPl2tD.js";import"./Autocomplete-Cjwd0E5w.js";import"./useLoadMoreSentinel-5pzo45qM.js";import"./Input-BlxJUvmP.js";import"./ListBox-BJ00a9pi.js";import"./SelectionIndicator-hZ2aJyFA.js";import"./Separator-BZfU-5n-.js";import"./Text-BkIwty03.js";import"./useListState--dRm9Sdv.js";import"./Dialog-Cw_SaFke.js";import"./Heading-DEBigDmy.js";import"./useOverlayTriggerState-cbgtZx68.js";import"./VisuallyHidden-CFlQHeHa.js";import"./animation-DZyExQU9.js";import"./SearchField-Bs90MpfF.js";import"./FieldError-t0TmtS0K.js";import"./Form-DXQVxY_N.js";import"./useFormValidation-BTEFhE1X.js";import"./useTextField-DW3Rc6Bj.js";import"./useField-CFsNGivn.js";import"./useFormReset-zzFoRd2l.js";import"./Virtualizer-DBd-32dB.js";import"./useFilter-CDLQN_7u.js";import"./getNodeText-DtyjiGbz.js";import"./BUIRoutingProvider-B0fWUCkI.js";import"./Link-DBzs-4DY.js";import"./Tooltip-DwYcGC8Q.js";import"./useTooltipTriggerState-fBS4lVGx.js";import"./VisuallyHidden-7W4aiY23.js";import"./Tabs-BPvvCApf.js";import"./useHasTabbableChild-KML3kKaM.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
